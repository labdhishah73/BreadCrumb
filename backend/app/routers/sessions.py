from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import HintRecord, MistakeRecord, PaperReading, Problem, StudySession, User
from app.schemas import (
    HintOut,
    HintRequest,
    RunResultOut,
    SessionEndRequest,
    SessionOut,
    SessionRunRequest,
    SessionStartRequest,
)
from app.services.code_runner import run_python_in_sandbox
from app.services.gemini_client import generate_text
from app.services.hint_engine import LEVEL_NAMES, compute_next_level, generate_guarded_hint

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


def _to_session_out(s: StudySession) -> SessionOut:
    return SessionOut(
        id=s.id,
        problem_id=s.problem_id,
        problem_name=s.problem.name if s.problem else "",
        problem_topic=s.problem.topic if s.problem else "",
        mode=s.mode,
        current_level=s.current_level,
        hints_used=s.hints_used,
        started_at=s.started_at,
        ended_at=s.ended_at,
        outcome=s.outcome,
        final_code=s.final_code,
        takeaway=s.takeaway,
        hints=[
            HintOut(
                id=h.id,
                level=h.level,
                level_name=LEVEL_NAMES.get(h.level, ""),
                mode=h.mode,
                content=h.content,
                guard_passed=h.guard_passed,
                created_at=h.created_at,
            )
            for h in s.hints
        ],
        mistakes=s.mistakes,
    )


@router.post("", response_model=SessionOut)
def start_session(
    payload: SessionStartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    problem = db.query(Problem).filter(Problem.id == payload.problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")

    session = StudySession(
        user_id=current_user.id,
        problem_id=problem.id,
        mode=payload.mode,
        final_code=problem.starter_code,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return _to_session_out(session)


@router.post("/{session_id}/run", response_model=RunResultOut)
def run_code(
    session_id: int,
    payload: SessionRunRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(StudySession)
        .filter(StudySession.id == session_id, StudySession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.final_code = payload.code
    result = run_python_in_sandbox(payload.code, session.problem.test_cases_json)

    if result.status not in ("passed", "no_tests"):
        detail = result.error_message
        if not detail and result.results:
            failing = next((r for r in result.results if not r.passed), None)
            if failing:
                detail = f"Failed test {failing.index + 1}: input={failing.input_repr}, expected={failing.expected_repr}, got={failing.actual_repr}"
        db.add(
            MistakeRecord(
                user_id=current_user.id,
                session_id=session.id,
                problem_id=session.problem_id,
                category=result.status,
                topic=session.problem.topic,
                detail=detail[:500],
            )
        )
    db.commit()
    return result


@router.post("/{session_id}/hint", response_model=HintOut)
def request_hint(
    session_id: int,
    payload: HintRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(StudySession)
        .filter(StudySession.id == session_id, StudySession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    active_mode = payload.mode or session.mode
    session.mode = active_mode
    if payload.code:
        session.final_code = payload.code

    level, requires_confirmation = compute_next_level(
        session=session,
        mode=active_mode,
        confirm_full_solution=payload.confirm_full_solution,
        last_failure=payload.last_failure,
        student_code=payload.code or session.final_code,
    )

    if requires_confirmation:
        return HintOut(
            level=4,
            level_name=LEVEL_NAMES[4],
            mode=active_mode,
            content="You are about to unlock Level 5 (Full Solution). Confirm if you want to see it, or keep working with your current hints.",
            guard_passed=True,
            requires_confirmation=True,
        )

    latest_paper = (
        db.query(PaperReading)
        .filter(PaperReading.session_id == session.id)
        .order_by(PaperReading.version.desc())
        .first()
    )
    paper_context = ""
    if latest_paper:
        paper_context = (
            f"Summary: {latest_paper.summary_text}\n"
            f"Blocks: {latest_paper.blocks_json[:1200]}\n"
            f"Checks: {latest_paper.checks_json[:600]}"
        )

    hint_text, guard_passed = generate_guarded_hint(
        user=current_user,
        problem=session.problem,
        session=session,
        mode=active_mode,
        level=level,
        student_code=payload.code or session.final_code,
        student_message=payload.student_message,
        last_failure=payload.last_failure,
        paper_context=paper_context,
    )

    record = HintRecord(
        session_id=session.id,
        level=level,
        mode=active_mode,
        content=hint_text,
        guard_passed=guard_passed,
    )
    db.add(record)

    if active_mode != "exam":
        session.current_level = level
        session.hints_used += 1
        session.last_hint_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(record)
    return HintOut(
        id=record.id,
        level=record.level,
        level_name=LEVEL_NAMES.get(record.level, ""),
        mode=record.mode,
        content=record.content,
        guard_passed=record.guard_passed,
        requires_confirmation=False,
        created_at=record.created_at,
    )


@router.post("/{session_id}/end", response_model=SessionOut)
def end_session(
    session_id: int,
    payload: SessionEndRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(StudySession)
        .filter(StudySession.id == session_id, StudySession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.outcome = payload.outcome
    session.ended_at = datetime.now(timezone.utc)
    if payload.final_code:
        session.final_code = payload.final_code

    takeaway = payload.takeaway.strip()
    if not takeaway:
        ai_takeaway = generate_text(
            f"Write a concise 1-sentence study takeaway for a student who finished '{session.problem.name}' "
            f"({session.problem.topic}) with outcome '{payload.outcome}' using {session.hints_used} hints."
        )
        takeaway = ai_takeaway or f"Practiced {session.problem.name} ({session.problem.topic}) — {payload.outcome.replace('_', ' ')}."
    session.takeaway = takeaway

    if payload.outcome in ("solved_alone", "solved_with_hints"):
        session.problem.status = "solved"

    db.commit()
    db.refresh(session)
    return _to_session_out(session)
