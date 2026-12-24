import json

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Problem, Sheet, User
from app.schemas import ProblemOut

router = APIRouter(prefix="/api/problems", tags=["problems"])


def _to_out(p: Problem) -> ProblemOut:
    has_tests = False
    try:
        has_tests = len(json.loads(p.test_cases_json or "[]")) > 0
    except Exception:
        has_tests = False
    return ProblemOut(
        id=p.id,
        sheet_id=p.sheet_id,
        order_index=p.order_index,
        name=p.name,
        topic=p.topic,
        difficulty=p.difficulty,
        link=p.link,
        source=p.source or "Custom",
        sheet_tag=p.sheet_tag or "",
        topic_guessed=p.topic_guessed,
        status=p.status,
        description=p.description,
        starter_code=p.starter_code,
        has_verified_tests=has_tests,
    )


@router.get("/starter", response_model=list[ProblemOut])
def list_starter_problems(
    source: str | None = Query(default=None),
    sheet_tag: str | None = Query(default=None),
    verified_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    q = db.query(Problem).filter(Problem.sheet_id.is_(None))
    if source:
        q = q.filter(Problem.source == source)
    if sheet_tag:
        q = q.filter(Problem.sheet_tag == sheet_tag)
    rows = [_to_out(p) for p in q.order_by(Problem.order_index).all()]
    if verified_only:
        rows = [r for r in rows if r.has_verified_tests]
    return rows


@router.get("/suggested", response_model=ProblemOut | None)
def suggested_next_problem(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user_problem = (
        db.query(Problem)
        .join(Sheet, Problem.sheet_id == Sheet.id)
        .filter(Sheet.user_id == current_user.id, Problem.status != "solved")
        .order_by(Problem.order_index)
        .first()
    )
    if user_problem:
        return _to_out(user_problem)
    starter = (
        db.query(Problem)
        .filter(Problem.sheet_id.is_(None), Problem.status != "solved")
        .order_by(Problem.order_index)
        .first()
    )
    return _to_out(starter) if starter else None


@router.get("/{problem_id}", response_model=ProblemOut)
def get_problem(problem_id: int, db: Session = Depends(get_db)):
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    return _to_out(problem)
