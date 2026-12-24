import json
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import PaperReading, StudySession, User
from app.services.paper_service import (
    check_dry_run_table,
    check_flowchart,
    detect_and_flatten_page,
    read_paper_with_vision,
)

router = APIRouter(prefix="/api/paper", tags=["paper"])


class PaperReadingOut(BaseModel):
    id: int
    session_id: int
    version: int
    summary_text: str
    has_unclear: bool
    blocks: list[dict[str, Any]]
    checks: list[dict[str, Any]]
    created_at: datetime


class DryRunCheckRequest(BaseModel):
    student_table: list[dict[str, Any]]
    student_code: str
    input_args: list[Any]


class FlowchartCheckRequest(BaseModel):
    nodes: list[dict[str, Any]]
    edges: list[dict[str, Any]]


def _to_out(r: PaperReading) -> PaperReadingOut:
    return PaperReadingOut(
        id=r.id,
        session_id=r.session_id,
        version=r.version,
        summary_text=r.summary_text,
        has_unclear=r.has_unclear,
        blocks=json.loads(r.blocks_json or "[]"),
        checks=json.loads(r.checks_json or "[]"),
        created_at=r.created_at,
    )


@router.post("/detect")
async def detect_page(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Detects page corners and sharpness in memory, then discards the image."""
    data = await file.read()
    res = detect_and_flatten_page(data)
    res.pop("flat_bytes", None)
    return res


@router.post("/sessions/{session_id}/analyze", response_model=PaperReadingOut)
async def analyze_paper(
    session_id: int,
    file: UploadFile = File(...),
    student_code: str = Form(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Flattens page in memory, reads handwriting with Gemini Vision, runs checks, stores text only."""
    session = (
        db.query(StudySession)
        .filter(StudySession.id == session_id, StudySession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    raw_bytes = await file.read()
    det = detect_and_flatten_page(raw_bytes)
    flat_bytes = det.get("flat_bytes") or raw_bytes

    ocr = read_paper_with_vision(
        flat_bytes=flat_bytes,
        problem_name=session.problem.name,
        problem_desc=session.problem.description,
    )
    # Explicitly discard image bytes from local scope
    del raw_bytes, flat_bytes

    blocks = ocr["blocks"]
    checks: list[dict[str, Any]] = []

    # First test case args if available (for dry-run trace verification)
    first_args: list[Any] = []
    try:
        tcs = json.loads(session.problem.test_cases_json or "[]")
        if tcs and isinstance(tcs[0].get("args"), list):
            first_args = tcs[0]["args"]
    except Exception:
        first_args = []

    code_for_check = student_code.strip() or session.final_code or ""
    for block in blocks:
        btype = str(block.get("type", "")).lower()
        if btype == "dry_run_table" and block.get("table_rows") and first_args:
            checks.append(check_dry_run_table(block["table_rows"], code_for_check, first_args))
        elif btype == "flowchart" and isinstance(block.get("flowchart"), dict):
            checks.append(check_flowchart(block["flowchart"]))

    prev_count = db.query(PaperReading).filter(PaperReading.session_id == session.id).count()
    reading = PaperReading(
        session_id=session.id,
        version=prev_count + 1,
        blocks_json=json.dumps(blocks),
        summary_text=ocr["summary"],
        has_unclear=ocr["has_unclear"],
        checks_json=json.dumps(checks),
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)
    return _to_out(reading)


@router.get("/sessions/{session_id}/readings", response_model=list[PaperReadingOut])
def list_readings(
    session_id: int,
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
    rows = (
        db.query(PaperReading)
        .filter(PaperReading.session_id == session.id)
        .order_by(PaperReading.version.desc())
        .all()
    )
    return [_to_out(r) for r in rows]


@router.delete("/readings/{reading_id}")
def delete_reading(
    reading_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reading = (
        db.query(PaperReading)
        .join(StudySession)
        .filter(PaperReading.id == reading_id, StudySession.user_id == current_user.id)
        .first()
    )
    if not reading:
        raise HTTPException(status_code=404, detail="Paper reading not found")
    db.delete(reading)
    db.commit()
    return {"deleted": True}


@router.post("/check-dry-run")
def run_dry_run_check(
    payload: DryRunCheckRequest,
    current_user: User = Depends(get_current_user),
):
    return check_dry_run_table(payload.student_table, payload.student_code, payload.input_args)


@router.post("/check-flowchart")
def run_flowchart_check(
    payload: FlowchartCheckRequest,
    current_user: User = Depends(get_current_user),
):
    return check_flowchart({"nodes": payload.nodes, "edges": payload.edges})
