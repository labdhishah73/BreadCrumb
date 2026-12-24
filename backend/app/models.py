from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    goal: Mapped[str] = mapped_column(String(120), default="Placements")
    level: Mapped[str] = mapped_column(String(50), default="Beginner")
    preferred_language: Mapped[str] = mapped_column(String(40), default="python")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    sheets: Mapped[list["Sheet"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    sessions: Mapped[list["StudySession"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    mistakes: Mapped[list["MistakeRecord"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class Sheet(Base):
    __tablename__ = "sheets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    source_type: Mapped[str] = mapped_column(String(40), default="text")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped["User"] = relationship(back_populates="sheets")
    problems: Mapped[list["Problem"]] = relationship(
        back_populates="sheet", cascade="all, delete-orphan", order_by="Problem.order_index"
    )


class Problem(Base):
    __tablename__ = "problems"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    sheet_id: Mapped[int | None] = mapped_column(ForeignKey("sheets.id"), nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=0)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    topic: Mapped[str] = mapped_column(String(100), default="General")
    difficulty: Mapped[str] = mapped_column(String(40), default="Medium")
    link: Mapped[str] = mapped_column(String(500), default="")
    source: Mapped[str] = mapped_column(String(60), default="Custom")
    sheet_tag: Mapped[str] = mapped_column(String(80), default="")
    topic_guessed: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[str] = mapped_column(String(40), default="unsolved")

    description: Mapped[str] = mapped_column(Text, default="")
    starter_code: Mapped[str] = mapped_column(Text, default="")
    test_cases_json: Mapped[str] = mapped_column(Text, default="[]")
    reference_solution: Mapped[str] = mapped_column(Text, default="")

    sheet: Mapped["Sheet | None"] = relationship(back_populates="problems")
    sessions: Mapped[list["StudySession"]] = relationship(back_populates="problem")


class StudySession(Base):
    __tablename__ = "study_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    problem_id: Mapped[int] = mapped_column(ForeignKey("problems.id"), nullable=False)
    mode: Mapped[str] = mapped_column(String(40), default="hint")
    current_level: Mapped[int] = mapped_column(Integer, default=-1)
    hints_used: Mapped[int] = mapped_column(Integer, default=0)
    last_hint_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    outcome: Mapped[str] = mapped_column(String(40), default="in_progress")
    final_code: Mapped[str] = mapped_column(Text, default="")
    takeaway: Mapped[str] = mapped_column(Text, default="")

    user: Mapped["User"] = relationship(back_populates="sessions")
    problem: Mapped["Problem"] = relationship(back_populates="sessions")
    hints: Mapped[list["HintRecord"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", order_by="HintRecord.created_at"
    )
    mistakes: Mapped[list["MistakeRecord"]] = relationship(
        back_populates="session", cascade="all, delete-orphan"
    )
    paper_readings: Mapped[list["PaperReading"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", order_by="PaperReading.version"
    )


class HintRecord(Base):
    __tablename__ = "hint_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("study_sessions.id"), nullable=False)
    level: Mapped[int] = mapped_column(Integer, nullable=False)
    mode: Mapped[str] = mapped_column(String(40), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    guard_passed: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    session: Mapped["StudySession"] = relationship(back_populates="hints")


class MistakeRecord(Base):
    __tablename__ = "mistake_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    session_id: Mapped[int] = mapped_column(ForeignKey("study_sessions.id"), nullable=False)
    problem_id: Mapped[int] = mapped_column(ForeignKey("problems.id"), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    topic: Mapped[str] = mapped_column(String(100), default="General")
    detail: Mapped[str] = mapped_column(Text, default="")
    recovery_level: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped["User"] = relationship(back_populates="mistakes")
    session: Mapped["StudySession"] = relationship(back_populates="mistakes")


class PaperReading(Base):
    """Stores ONLY extracted text/structured blocks read from paper (never raw images)."""

    __tablename__ = "paper_readings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("study_sessions.id"), nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1)
    blocks_json: Mapped[str] = mapped_column(Text, default="[]")
    summary_text: Mapped[str] = mapped_column(Text, default="")
    has_unclear: Mapped[bool] = mapped_column(Boolean, default=False)
    checks_json: Mapped[str] = mapped_column(Text, default="[]")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    session: Mapped["StudySession"] = relationship(back_populates="paper_readings")
