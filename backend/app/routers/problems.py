import json
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.dataset.curated import BLIND_75_INDEX, VERIFIED_PROBLEMS, detect_source_from_link
from app.dataset.extended_catalog import GFG_INDEX, HACKERRANK_INDEX, LEETCODE_EXTRA_INDEX
from app.models import Problem, Sheet, User
from app.schemas import ProblemOut
from app.services.gemini_client import generate_text

router = APIRouter(prefix="/api/problems", tags=["problems"])

_CF_PATH = Path(__file__).resolve().parent.parent / "dataset" / "codeforces_catalog.json"
_AC_PATH = Path(__file__).resolve().parent.parent / "dataset" / "atcoder_catalog.json"
_CATALOG_CACHE: list[dict[str, Any]] | None = None
_TOPICS_CACHE: list[str] | None = None
_STATS_CACHE: dict[str, int] | None = None
_SUMMARY_CACHE: dict[str, str] = {}


def _make_summary(name: str, topic: str, tags: list[str], rating: int | None, source: str, slug: str | None = None) -> str:
    if slug and slug in VERIFIED_PROBLEMS:
        first_para = VERIFIED_PROBLEMS[slug]["description"].split("\n")[0].strip()
        return first_para.replace("`", "")
    tag_list = [t for t in tags if t]
    tag_str = ", ".join(tag_list[:3]) if tag_list else topic.lower()
    if source == "Codeforces":
        tier = f"rated {rating}" if rating is not None else "unrated"
        return f"Focus: {tag_str} ({tier}). Click AI Summary for a plain-English overview."
    if source == "AtCoder":
        return f"{topic} task ({tag_str}). Click AI Summary for a plain-English overview."
    return f"{topic} classic on {source}. Click AI Summary for a plain-English overview."


def _get_full_catalog() -> tuple[list[dict[str, Any]], list[str], dict[str, int]]:
    global _CATALOG_CACHE, _TOPICS_CACHE, _STATS_CACHE
    if _CATALOG_CACHE is not None and _TOPICS_CACHE is not None and _STATS_CACHE is not None:
        return _CATALOG_CACHE, _TOPICS_CACHE, _STATS_CACHE

    items: list[dict[str, Any]] = []
    seen_lc: set[str] = set()

    for sheet_tag, rows in (("Blind 75", BLIND_75_INDEX), ("NeetCode 150+", LEETCODE_EXTRA_INDEX)):
        for name, topic, difficulty, slug in rows:
            if slug in seen_lc:
                continue
            seen_lc.add(slug)
            items.append(
                {
                    "key": f"lc-{slug}",
                    "name": name,
                    "topic": topic,
                    "tags": [topic.lower(), sheet_tag.lower()],
                    "rating": None,
                    "difficulty": difficulty,
                    "source": "LeetCode",
                    "sheet_tag": sheet_tag,
                    "link": f"https://leetcode.com/problems/{slug}/",
                    "has_verified_tests": slug in VERIFIED_PROBLEMS,
                    "summary": _make_summary(name, topic, [topic.lower()], None, "LeetCode", slug=slug),
                }
            )

    for idx, (name, topic, difficulty, link) in enumerate(GFG_INDEX):
        items.append(
            {
                "key": f"gfg-{idx}",
                "name": name,
                "topic": topic,
                "tags": [topic.lower(), "placement"],
                "rating": None,
                "difficulty": difficulty,
                "source": "GeeksforGeeks",
                "sheet_tag": "GFG Classics",
                "link": link,
                "has_verified_tests": False,
                "summary": _make_summary(name, topic, [topic.lower()], None, "GeeksforGeeks"),
            }
        )

    for idx, (name, topic, difficulty, link) in enumerate(HACKERRANK_INDEX):
        items.append(
            {
                "key": f"hr-{idx}",
                "name": name,
                "topic": topic,
                "tags": [topic.lower(), "interview-kit"],
                "rating": None,
                "difficulty": difficulty,
                "source": "HackerRank",
                "sheet_tag": "Interview Prep Kit",
                "link": link,
                "has_verified_tests": False,
                "summary": _make_summary(name, topic, [topic.lower()], None, "HackerRank"),
            }
        )

    if _CF_PATH.exists():
        try:
            cf_rows = json.loads(_CF_PATH.read_text(encoding="utf-8"))
            for row in cf_rows:
                tags = row.get("tags", [])
                topic = row.get("topic", "General")
                rating = row.get("rating")
                items.append(
                    {
                        "key": row["id"],
                        "name": row["name"],
                        "topic": topic,
                        "tags": tags,
                        "rating": rating,
                        "difficulty": row.get("difficulty", "Unrated"),
                        "source": "Codeforces",
                        "sheet_tag": "Codeforces Problemset",
                        "link": row["link"],
                        "has_verified_tests": False,
                        "summary": _make_summary(row["name"], topic, tags, rating, "Codeforces"),
                    }
                )
        except Exception:
            pass

    if _AC_PATH.exists():
        try:
            ac_rows = json.loads(_AC_PATH.read_text(encoding="utf-8"))
            for row in ac_rows:
                tags = row.get("tags", [])
                topic = row.get("topic", "AtCoder")
                items.append(
                    {
                        "key": row["id"],
                        "name": row["name"],
                        "topic": topic,
                        "tags": tags,
                        "rating": None,
                        "difficulty": row.get("difficulty", "Easy"),
                        "source": "AtCoder",
                        "sheet_tag": row.get("sheet_tag", "AtCoder"),
                        "link": row["link"],
                        "has_verified_tests": False,
                        "summary": _make_summary(row["name"], topic, tags, None, "AtCoder"),
                    }
                )
        except Exception:
            pass

    stats: dict[str, int] = {"total": len(items), "verified": 0}
    for it in items:
        src = it["source"]
        stats[src] = stats.get(src, 0) + 1
        if it["has_verified_tests"]:
            stats["verified"] += 1

    topic_set = sorted({t for it in items for t in (it.get("tags") or []) if t})
    _CATALOG_CACHE = items
    _TOPICS_CACHE = topic_set
    _STATS_CACHE = stats
    return items, topic_set, stats


class OpenCatalogProblemRequest(BaseModel):
    name: str
    topic: str = "General"
    difficulty: str = "Medium"
    link: str = ""
    source: str = ""
    sheet_tag: str = ""


class SummarizeProblemRequest(BaseModel):
    key: str = ""
    name: str
    source: str = ""
    topic: str = ""
    tags: list[str] = []
    difficulty: str = ""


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


@router.get("/stats")
def catalog_stats():
    _, _, stats = _get_full_catalog()
    return stats


@router.post("/summarize")
def summarize_problem(payload: SummarizeProblemRequest):
    cache_key = payload.key or f"{payload.source}:{payload.name}"
    if cache_key in _SUMMARY_CACHE:
        return {"summary": _SUMMARY_CACHE[cache_key]}

    tags_str = ", ".join(payload.tags[:5]) if payload.tags else payload.topic
    prompt = (
        f"Give a beginner-friendly 1-2 sentence plain-English summary of what the "
        f"{payload.source} programming problem '{payload.name}' (difficulty: {payload.difficulty}, tags: {tags_str}) "
        f"asks the solver to do. Do NOT give the solution, algorithm trick, or code. "
        f"If you are not sure about the exact problem, say so briefly and describe the likely topic ({tags_str})."
    )
    ai = generate_text(
        prompt,
        system_instruction="Be concise (max 2 sentences), plain-English, and spoiler-free.",
    )
    summary = ai or f"Practice problem on {payload.source} covering {tags_str}. Open Source for the official statement."
    _SUMMARY_CACHE[cache_key] = summary
    return {"summary": summary}


@router.get("/starter", response_model=list[ProblemOut])
def list_starter_problems(
    source: str | None = Query(default=None),
    sheet_tag: str | None = Query(default=None),
    verified_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    q = db.query(Problem).filter(Problem.sheet_id.is_(None), Problem.sheet_tag.in_(["Blind 75", "Codeforces Starter"]))
    if source:
        q = q.filter(Problem.source == source)
    if sheet_tag:
        q = q.filter(Problem.sheet_tag == sheet_tag)
    rows = [_to_out(p) for p in q.order_by(Problem.order_index).all()]
    if verified_only:
        rows = [r for r in rows if r.has_verified_tests]
    return rows


@router.get("/catalog")
def search_catalog(
    q: str = Query(default=""),
    source: str = Query(default=""),
    tag: str = Query(default=""),
    min_rating: int | None = Query(default=None),
    max_rating: int | None = Query(default=None),
    verified_only: bool = Query(default=False),
    status: str = Query(default=""),
    sort: str = Query(default="rating_asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=60),
    db: Session = Depends(get_db),
):
    catalog, all_tags, _ = _get_full_catalog()
    solved_links = {
        row[0]
        for row in db.query(Problem.link).filter(Problem.status == "solved", Problem.link != "").all()
    }

    ql = q.strip().lower()
    tl = tag.strip().lower()
    sl = status.strip().lower()

    filtered = catalog
    if source:
        filtered = [it for it in filtered if it["source"].lower() == source.lower()]
    if verified_only:
        filtered = [it for it in filtered if it["has_verified_tests"]]
    if ql:
        filtered = [
            it for it in filtered
            if ql in it["name"].lower() or ql in it["topic"].lower() or ql in " ".join(it.get("tags") or []).lower()
        ]
    if tl:
        filtered = [it for it in filtered if tl in [t.lower() for t in (it.get("tags") or [])]]
    if min_rating is not None:
        filtered = [it for it in filtered if it.get("rating") is not None and it["rating"] >= min_rating]
    if max_rating is not None:
        filtered = [it for it in filtered if it.get("rating") is not None and it["rating"] <= max_rating]
    if sl == "solved":
        filtered = [it for it in filtered if it["link"] in solved_links]
    elif sl == "unsolved":
        filtered = [it for it in filtered if it["link"] not in solved_links]

    if sort == "rating_desc":
        filtered = sorted(filtered, key=lambda x: (x.get("rating") is None, -(x.get("rating") or 0), x["name"]))
    elif sort == "name_asc":
        filtered = sorted(filtered, key=lambda x: x["name"].lower())
    else:
        filtered = sorted(filtered, key=lambda x: (x.get("rating") is None, x.get("rating") or 9999, x["name"]))

    # Platform-relevant tag list
    tag_source = [it for it in catalog if it["source"].lower() == source.lower()] if source else catalog
    scoped_tags = sorted({t for it in tag_source for t in (it.get("tags") or []) if t})[:80]

    total = len(filtered)
    start = (page - 1) * page_size
    page_items = [
        {**it, "status": "solved" if it["link"] in solved_links else "unsolved"}
        for it in filtered[start : start + page_size]
    ]
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": page_items,
        "tags": scoped_tags,
    }


@router.post("/open-external", response_model=ProblemOut)
def open_catalog_problem(
    payload: OpenCatalogProblemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    link = payload.link.strip()
    if link:
        existing = db.query(Problem).filter(Problem.link == link, Problem.sheet_id.is_(None)).first()
        if existing:
            return _to_out(existing)

    source = payload.source.strip() or detect_source_from_link(link)
    problem = Problem(
        sheet_id=None,
        order_index=9999,
        name=payload.name.strip(),
        topic=payload.topic.strip() or "General",
        difficulty=payload.difficulty.strip() or "Medium",
        link=link,
        source=source,
        sheet_tag=payload.sheet_tag.strip() or f"{source} Problemset",
        topic_guessed=False,
        description=(
            f"{payload.name.strip()} ({payload.topic.strip()}, {payload.difficulty.strip()}) on {source}.\n\n"
            f"Open the official {source} link to read the full statement and submit against the judge, "
            "and use Breadcrumb's Hint Ladder, Paper Mode, or Review Mode here while you work."
        ),
        starter_code="def solve(*args):\n    # Write or paste your solution here for hints & review\n    pass\n",
        test_cases_json="[]",
        reference_solution="",
    )
    db.add(problem)
    db.commit()
    db.refresh(problem)
    return _to_out(problem)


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
        .filter(Problem.sheet_id.is_(None), Problem.sheet_tag.in_(["Blind 75", "Codeforces Starter"]), Problem.status != "solved")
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
