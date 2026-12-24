import re
from datetime import datetime, timezone

from app.models import Problem, StudySession, User
from app.services.gemini_client import generate_text

LEVEL_NAMES = {
    -1: "Silent (Exam)",
    0: "Check Understanding",
    1: "Nudge",
    2: "Concept",
    3: "Approach",
    4: "Skeleton",
    5: "Full Solution",
}

MODE_SETTINGS = {
    "hint": {"max_level": 5, "style": "nudge then explain step by step"},
    "socratic": {"max_level": 1, "style": "ask guiding questions only, never explain"},
    "dry_run": {"max_level": 3, "style": "step through the student's logic with example values and ask them to fill in the next step"},
    "review": {"max_level": 5, "style": "critique finished work for correctness, time/space complexity, edge cases, and style"},
    "concept": {"max_level": 3, "style": "teach the underlying data structure or algorithm with a tiny example"},
    "exam": {"max_level": -1, "style": "silent until submit"},
}

SAFE_TEMPLATES = {
    0: "Before we dive in, how would you describe what this problem is asking in your own words, and what have you tried so far?",
    1: "Think about what information you need to remember as you scan through the input. Could you avoid re-checking earlier elements?",
    2: "Consider which data structure or pattern lets you look up or narrow down candidates faster than checking every pair.",
    3: "Try breaking this into three steps: 1) decide what state to track as you iterate, 2) check whether the current element completes a valid answer, and 3) update your state before moving on.",
    4: "Pseudocode skeleton:\n1. Initialize your helper structure.\n2. Loop over each item in the input:\n   - Check if the needed complement/condition is already satisfied.\n   - Otherwise, record the current item.\n3. Return the default result if no match is found.",
}


def _has_student_attempt(student_code: str) -> bool:
    for ln in (student_code or "").splitlines():
        clean = re.sub(r"#.*", "", ln).strip()
        if not clean or clean == "pass" or re.match(r"^def\s+solve\s*\(.*\)\s*:$", clean):
            continue
        return True
    return False


def compute_next_level(
    session: StudySession,
    mode: str,
    confirm_full_solution: bool,
    last_failure: str,
    student_code: str = "",
) -> tuple[int, bool]:
    """Returns (target_level, requires_confirmation)."""
    if mode == "exam":
        return -1, False
    if mode == "review":
        if not _has_student_attempt(student_code):
            return 0, False
        return 3, False

    max_level = MODE_SETTINGS.get(mode, MODE_SETTINGS["hint"])["max_level"]
    level = session.current_level + 1
    if level < 0:
        level = 0

    if last_failure in ("crash", "too_slow", "wrong_answer") and level < 2:
        level = min(4, level + 1)

    level = min(level, max_level)

    if level == 5:
        too_soon = False
        if session.last_hint_at is not None:
            last_at = session.last_hint_at
            if last_at.tzinfo is None:
                last_at = last_at.replace(tzinfo=timezone.utc)
            elapsed = (datetime.now(timezone.utc) - last_at).total_seconds()
            too_soon = elapsed < 15
        if session.hints_used < 3 or too_soon:
            return 4, False
        if not confirm_full_solution:
            return 4, True

    return level, False


def _rule_based_guard_fails(hint_text: str, level: int) -> bool:
    if level < 4 and "```" in hint_text:
        return True
    if level < 3 and re.search(r"\bO\s*\([^)]+\)", hint_text):
        return True
    if level <= 1 and re.search(r"\bdef\s+\w+\s*\(", hint_text):
        return True
    return False


def check_hint_guard(hint_text: str, level: int, reference_solution: str, mode: str = "hint") -> bool:
    """Returns True if hint is safe for the given level, False if too revealing."""
    if _rule_based_guard_fails(hint_text, level):
        return False
    if level >= 5 and mode != "review":
        return True

    guard_prompt = (
        f"You are the Hint Guard for a DSA tutor.\n"
        f"Allowed hint level: {level} ({LEVEL_NAMES.get(level, '')}).\n"
        f"Rules:\n"
        f"- Level 0: only ask the student to explain or share what they tried.\n"
        f"- Level 1: only a small guiding question, no algorithm/data-structure name.\n"
        f"- Level 2: may name the concept, no step-by-step approach or code.\n"
        f"- Level 3: plain-word steps only, no code or pseudocode.\n"
        f"- Level 4: pseudocode with blanks only, no full working solution.\n\n"
        f"Reference solution (secret):\n{reference_solution}\n\n"
        f"Candidate hint:\n{hint_text}\n\n"
        f"Does this hint reveal MORE than level {level} is allowed to? Answer strictly YES or NO."
    )
    verdict = generate_text(guard_prompt)
    if verdict is None:
        return True
    return not verdict.upper().startswith("YES")


def generate_guarded_hint(
    user: User,
    problem: Problem,
    session: StudySession,
    mode: str,
    level: int,
    student_code: str,
    student_message: str = "",
    last_failure: str = "",
    paper_context: str = "",
) -> tuple[str, bool]:
    if mode == "exam":
        return "Exam mode is active: hints are disabled until you finish and submit.", True

    if mode == "review":
        if not _has_student_attempt(student_code):
            return (
                "Write your solution attempt in the editor first, then ask in Review mode for feedback on correctness, time/space complexity, and edge cases.",
                True,
            )

    mode_info = MODE_SETTINGS.get(mode, MODE_SETTINGS["hint"])
    system_prompt = (
        "You are Breadcrumb, a patient AI DSA tutor. Never give the full answer unless level == 5. "
        "Always read the ENTIRE student code provided and base your hint directly on what they wrote (referencing their variables, loops, or logic). "
        "In review mode, critique the student's existing code (correctness, complexity, edge cases, style) and NEVER write a full replacement solution. "
        "Be concise and encouraging."
    )

    for attempt in range(3):
        strict_note = " Be EXTRA careful not to leak code or later steps." if attempt > 0 else ""
        paper_section = f"\nStudent Paper Work (latest reading):\n{paper_context}\n" if paper_context else ""
        prompt = (
            f"Student: {user.name} (Level: {user.level}, Language: {user.preferred_language})\n"
            f"Problem: {problem.name} ({problem.topic}, {problem.difficulty})\n"
            f"Description:\n{problem.description}\n\n"
            f"Tutor Mode: {mode} ({mode_info['style']})\n"
            f"Target Hint Level: {level} — {LEVEL_NAMES.get(level, '')}{strict_note}\n"
            f"Last Run Failure: {last_failure or 'none'}\n"
            f"Student Question/Note: {student_message or 'none'}\n"
            f"Student Current Code:\n{student_code or '(empty)'}\n"
            f"{paper_section}\n"
            f"Write the hint for level {level} only."
        )
        candidate = generate_text(prompt, system_instruction=system_prompt)
        if candidate is None:
            # Offline/no-API-key fallback
            fallback = SAFE_TEMPLATES.get(level, SAFE_TEMPLATES[4])
            if level == 5 and problem.reference_solution:
                fallback = f"Here is the reference solution:\n```python\n{problem.reference_solution}\n```"
            return fallback, True

        if check_hint_guard(candidate, level, problem.reference_solution, mode=mode):
            return candidate, True

    return SAFE_TEMPLATES.get(level, SAFE_TEMPLATES[2]), False
