import json

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.dataset.curated import build_curated_catalog
from app.models import Problem


def ensure_problem_columns(db: Session) -> None:
    """Safely adds new columns to existing SQLite databases without losing data."""
    try:
        cols = {row[1] for row in db.execute(text("PRAGMA table_info(problems)")).fetchall()}
        if "source" not in cols:
            db.execute(text("ALTER TABLE problems ADD COLUMN source VARCHAR(60) DEFAULT 'Custom'"))
        if "sheet_tag" not in cols:
            db.execute(text("ALTER TABLE problems ADD COLUMN sheet_tag VARCHAR(80) DEFAULT ''"))
        db.commit()
    except Exception:
        db.rollback()


def seed_starter_problems(db: Session) -> None:
    ensure_problem_columns(db)
    catalog = build_curated_catalog()
    existing_rows = db.query(Problem).filter(Problem.sheet_id.is_(None)).all()
    by_name = {r.name.strip().lower(): r for r in existing_rows}

    for item in catalog:
        key = item["name"].strip().lower()
        tc_json = json.dumps(item["test_cases"])
        if key in by_name:
            row = by_name[key]
            row.source = item["source"]
            row.sheet_tag = item["sheet_tag"]
            row.order_index = item["order_index"]
            row.link = item["link"]
            if item["test_cases"] and (not row.test_cases_json or row.test_cases_json == "[]"):
                row.description = item["description"]
                row.starter_code = item["starter_code"]
                row.test_cases_json = tc_json
                row.reference_solution = item["reference_solution"]
        else:
            db.add(
                Problem(
                    sheet_id=None,
                    order_index=item["order_index"],
                    name=item["name"],
                    topic=item["topic"],
                    difficulty=item["difficulty"],
                    link=item["link"],
                    source=item["source"],
                    sheet_tag=item["sheet_tag"],
                    topic_guessed=False,
                    description=item["description"],
                    starter_code=item["starter_code"],
                    test_cases_json=tc_json,
                    reference_solution=item["reference_solution"],
                )
            )
    db.commit()
