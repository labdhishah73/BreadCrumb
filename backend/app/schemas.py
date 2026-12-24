from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


TutorMode = Literal["hint", "socratic", "dry_run", "review", "concept", "exam"]


class UserCreate(BaseModel):
    email: str
    name: str
    password: str = Field(min_length=4)
    goal: str = "Placements"
    level: str = "Beginner"
    preferred_language: str = "python"


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    name: str
    goal: str
    level: str
    preferred_language: str

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ImportedProblemDraft(BaseModel):
    name: str
    topic: str = "General"
    difficulty: str = "Medium"
    link: str = ""
    topic_guessed: bool = False


class SheetImportTextRequest(BaseModel):
    title: str = "My DSA Sheet"
    source: str


class SheetConfirmRequest(BaseModel):
    title: str
    source_type: str = "text"
    problems: list[ImportedProblemDraft]


class ProblemOut(BaseModel):
    id: int
    sheet_id: int | None
    order_index: int
    name: str
    topic: str
    difficulty: str
    link: str
    source: str = "Custom"
    sheet_tag: str = ""
    topic_guessed: bool
    status: str
    description: str
    starter_code: str
    has_verified_tests: bool = False

    model_config = {"from_attributes": True}


class SheetOut(BaseModel):
    id: int
    title: str
    source_type: str
    created_at: datetime
    problems: list[ProblemOut] = []

    model_config = {"from_attributes": True}


class SessionStartRequest(BaseModel):
    problem_id: int
    mode: TutorMode = "hint"


class SessionRunRequest(BaseModel):
    code: str


class TestCaseResult(BaseModel):
    index: int
    input_repr: str
    expected_repr: str
    actual_repr: str
    passed: bool


class RunResultOut(BaseModel):
    status: Literal["passed", "syntax", "crash", "too_slow", "wrong_answer", "no_tests"]
    passed_count: int
    total_count: int
    error_message: str = ""
    results: list[TestCaseResult] = []


class HintRequest(BaseModel):
    code: str = ""
    mode: TutorMode | None = None
    student_message: str = ""
    confirm_full_solution: bool = False
    last_failure: str = ""


class HintOut(BaseModel):
    id: int | None = None
    level: int
    level_name: str
    mode: str
    content: str
    guard_passed: bool
    requires_confirmation: bool = False
    created_at: datetime | None = None


class SessionEndRequest(BaseModel):
    outcome: Literal["solved_alone", "solved_with_hints", "gave_up"]
    final_code: str = ""
    takeaway: str = ""


class MistakeOut(BaseModel):
    id: int
    category: str
    topic: str
    detail: str
    recovery_level: int | None
    created_at: datetime

    model_config = {"from_attributes": True}


class SessionOut(BaseModel):
    id: int
    problem_id: int
    problem_name: str = ""
    problem_topic: str = ""
    mode: str
    current_level: int
    hints_used: int
    started_at: datetime
    ended_at: datetime | None
    outcome: str
    final_code: str
    takeaway: str
    hints: list[HintOut] = []
    mistakes: list[MistakeOut] = []

    model_config = {"from_attributes": True}
