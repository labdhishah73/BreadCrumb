from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Problem, Sheet, User
from app.schemas import ProblemOut

router = APIRouter(prefix="/api/problems", tags=["problems"])


@router.get("/starter", response_model=list[ProblemOut])
def list_starter_problems(db: Session = Depends(get_db)):
    return db.query(Problem).filter(Problem.sheet_id.is_(None)).order_by(Problem.order_index).all()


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
        return user_problem
    return (
        db.query(Problem)
        .filter(Problem.sheet_id.is_(None), Problem.status != "solved")
        .order_by(Problem.order_index)
        .first()
    )


@router.get("/{problem_id}", response_model=ProblemOut)
def get_problem(problem_id: int, db: Session = Depends(get_db)):
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    return problem
