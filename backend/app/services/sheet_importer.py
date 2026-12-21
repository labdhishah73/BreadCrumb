import csv
import io
import json
import re
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup
from pypdf import PdfReader

from app.schemas import ImportedProblemDraft
from app.services.gemini_client import generate_text


def _normalise_key(text: str) -> str:
    text = text.strip().lower()
    if text.startswith("http"):
        parsed = urlparse(text)
        text = f"{parsed.netloc}{parsed.path}".rstrip("/")
    return re.sub(r"[^a-z0-9]+", "", text)


def _dedupe(rows: list[ImportedProblemDraft]) -> list[ImportedProblemDraft]:
    seen: set[str] = set()
    unique: list[ImportedProblemDraft] = []
    for row in rows:
        key = _normalise_key(row.link or row.name)
        if not key or key in seen:
            continue
        seen.add(key)
        if not row.topic or row.topic.strip().lower() in ("", "general", "unknown", "tbd"):
            row.topic = _guess_topic(row.name)
            row.topic_guessed = True
        unique.append(row)
    return unique


def _guess_topic(name: str) -> str:
    lower = name.lower()
    keywords = [
        ("tree", "Trees"),
        ("bst", "Trees"),
        ("graph", "Graphs"),
        ("island", "Graphs"),
        ("dp", "Dynamic Programming"),
        ("subarray", "Dynamic Programming"),
        ("knapsack", "Dynamic Programming"),
        ("stack", "Stack"),
        ("parenthes", "Stack"),
        ("queue", "Queue"),
        ("linked", "Linked List"),
        ("search", "Binary Search"),
        ("window", "Sliding Window"),
        ("stock", "Sliding Window"),
        ("sum", "Arrays & Hashing"),
        ("anagram", "Arrays & Hashing"),
    ]
    for kw, topic in keywords:
        if kw in lower:
            return topic
    return "Arrays & Hashing"


def _try_parse_table(text: str) -> list[ImportedProblemDraft] | None:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    if len(lines) < 2:
        return None

    # Markdown table
    if "|" in lines[0]:
        rows: list[ImportedProblemDraft] = []
        headers = [h.strip().lower() for h in lines[0].strip("|").split("|")]
        if not any(k in " ".join(headers) for k in ("problem", "name", "title", "question")):
            return None
        for ln in lines[1:]:
            if set(ln.replace("|", "").replace("-", "").replace(":", "").strip()) == set():
                continue
            cells = [c.strip() for c in ln.strip("|").split("|")]
            row_map = dict(zip(headers, cells))
            name = row_map.get("problem") or row_map.get("name") or row_map.get("title") or row_map.get("question") or ""
            if not name:
                continue
            rows.append(
                ImportedProblemDraft(
                    name=name,
                    topic=row_map.get("topic", "General") or "General",
                    difficulty=row_map.get("difficulty", "Medium") or "Medium",
                    link=row_map.get("link", row_map.get("url", "")) or "",
                )
            )
        return rows if rows else None

    # CSV
    if "," in lines[0]:
        reader = csv.DictReader(io.StringIO(text))
        if reader.fieldnames:
            lower_fields = {f.lower().strip(): f for f in reader.fieldnames}
            name_col = next((lower_fields[k] for k in ("problem", "name", "title", "question") if k in lower_fields), None)
            if name_col:
                rows = []
                for rec in reader:
                    name = (rec.get(name_col) or "").strip()
                    if not name:
                        continue
                    topic_col = lower_fields.get("topic") or lower_fields.get("category")
                    diff_col = lower_fields.get("difficulty") or lower_fields.get("level")
                    link_col = lower_fields.get("link") or lower_fields.get("url")
                    rows.append(
                        ImportedProblemDraft(
                            name=name,
                            topic=(rec.get(topic_col, "") if topic_col else "") or "General",
                            difficulty=(rec.get(diff_col, "") if diff_col else "") or "Medium",
                            link=(rec.get(link_col, "") if link_col else "") or "",
                        )
                    )
                if rows:
                    return rows
    return None


def _parse_with_ai_or_lines(text: str) -> list[ImportedProblemDraft]:
    ai_prompt = (
        "Extract a list of DSA coding problems from the text below. "
        "Return ONLY a JSON array of objects with keys: name, topic, difficulty, link. "
        "If topic or difficulty is missing, use 'General' or 'Medium'.\n\n"
        f"{text[:8000]}"
    )
    ai_raw = generate_text(ai_prompt)
    if ai_raw:
        match = re.search(r"\[.*\]", ai_raw, re.DOTALL)
        if match:
            try:
                data = json.loads(match.group(0))
                return [
                    ImportedProblemDraft(
                        name=str(item.get("name", "")).strip(),
                        topic=str(item.get("topic", "General")).strip() or "General",
                        difficulty=str(item.get("difficulty", "Medium")).strip() or "Medium",
                        link=str(item.get("link", "")).strip(),
                    )
                    for item in data
                    if item.get("name")
                ]
            except Exception:
                pass

    # Fallback: line-by-line extraction
    drafts: list[ImportedProblemDraft] = []
    for ln in text.splitlines():
        cleaned = re.sub(r"^\s*[-*\d.)]+\s*", "", ln).strip()
        if not cleaned or len(cleaned) < 3:
            continue
        url_match = re.search(r"https?://\S+", cleaned)
        link = url_match.group(0) if url_match else ""
        name = cleaned.replace(link, "").strip(" -|") if link else cleaned
        if name:
            drafts.append(ImportedProblemDraft(name=name[:180], link=link))
    return drafts


def import_from_text_or_url(source: str) -> tuple[list[ImportedProblemDraft], str]:
    stripped = source.strip()
    source_type = "text"
    content = stripped

    if stripped.startswith("http://") or stripped.startswith("https://"):
        source_type = "link"
        try:
            resp = httpx.get(stripped, timeout=10.0, follow_redirects=True)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "html.parser")
            content = soup.get_text("\n", strip=True)
        except Exception as exc:
            raise ValueError(f"Could not fetch URL ({exc}). If the sheet is private, export it as a file and upload it instead.")

    rows = _try_parse_table(content) or _parse_with_ai_or_lines(content)
    return _dedupe(rows), source_type


def extract_text_from_upload(filename: str, data: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(data))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    return data.decode("utf-8", errors="ignore")


def enrich_problem_with_ai(name: str, topic: str, link: str) -> dict[str, str]:
    """Ask Gemini for a problem description, starter_code, and test_cases_json."""
    fallback = {
        "description": f"Imported problem: {name}.\n\nLink: {link or 'N/A'}",
        "starter_code": "def solve(*args):\n    # Write your solution here\n    pass\n",
        "test_cases_json": "[]",
    }
    prompt = (
        f"For the DSA problem '{name}' (topic: {topic}), return ONLY valid JSON with keys:\n"
        f'- "description": concise 2-4 sentence problem statement with 1 example\n'
        f'- "starter_code": Python function signature named `solve(...)` with `pass`\n'
        f'- "test_cases": array of 3 objects, each with "args" (array of arguments to pass to solve) and "expected" (return value)\n'
        f"Ensure the test cases are valid JSON and match the `solve` signature."
    )
    raw = generate_text(prompt)
    if not raw:
        return fallback
    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        return fallback
    try:
        data = json.loads(match.group(0))
        tcs = data.get("test_cases", [])
        if not isinstance(tcs, list):
            tcs = []
        return {
            "description": str(data.get("description") or fallback["description"]),
            "starter_code": str(data.get("starter_code") or fallback["starter_code"]),
            "test_cases_json": json.dumps(tcs),
        }
    except Exception:
        return fallback
