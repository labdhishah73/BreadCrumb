from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import MistakeRecord, Problem, StudySession, User
from app.routers.sessions import _to_session_out
from app.schemas import MistakeOut, SessionOut

router = APIRouter(prefix="/api/history", tags=["history"])


class TakeawayUpdate(BaseModel):
    takeaway: str


@router.get("", response_model=list[SessionOut])
def list_history(
    topic: str | None = Query(default=None),
    outcome: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(StudySession).join(Problem).filter(StudySession.user_id == current_user.id)
    if topic:
        query = query.filter(Problem.topic.ilike(f"%{topic}%"))
    if outcome:
        query = query.filter(StudySession.outcome == outcome)
    sessions = query.order_by(StudySession.started_at.desc()).all()
    return [_to_session_out(s) for s in sessions]


@router.get("/mistakes", response_model=list[MistakeOut])
def list_mistakes(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(MistakeRecord)
        .filter(MistakeRecord.user_id == current_user.id)
        .order_by(MistakeRecord.created_at.desc())
        .all()
    )


@router.patch("/{session_id}/takeaway", response_model=SessionOut)
def update_takeaway(
    session_id: int,
    payload: TakeawayUpdate,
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
    session.takeaway = payload.takeaway.strip()
    db.commit()
    db.refresh(session)
    return _to_session_out(session)


@router.delete("/{session_id}")
def delete_session(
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
    db.delete(session)
    db.commit()
    return {"deleted": True}
