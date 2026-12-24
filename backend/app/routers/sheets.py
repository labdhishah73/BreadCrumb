import json

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.dataset.curated import detect_source_from_link, find_verified_match
from app.models import Problem, Sheet, User
from app.schemas import ImportedProblemDraft, SheetConfirmRequest, SheetImportTextRequest, SheetOut
from app.services.sheet_importer import enrich_problem_with_ai, extract_text_from_upload, import_from_text_or_url

router = APIRouter(prefix="/api/sheets", tags=["sheets"])


@router.get("", response_model=list[SheetOut])
def list_sheets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Sheet).filter(Sheet.user_id == current_user.id).order_by(Sheet.created_at.desc()).all()


@router.post("/preview-text")
def preview_text_or_url(
    payload: SheetImportTextRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        drafts, source_type = import_from_text_or_url(payload.source)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"title": payload.title, "source_type": source_type, "problems": drafts}


@router.post("/preview-file")
async def preview_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    data = await file.read()
    text = extract_text_from_upload(file.filename or "sheet.txt", data)
    if not text.strip():
        raise HTTPException(
            status_code=400,
            detail="Could not extract text from this file (if it is a scanned PDF, export it as .txt/.csv or paste the list).",
        )
    drafts, _ = import_from_text_or_url(text)
    return {
        "title": (file.filename or "Imported Sheet").rsplit(".", 1)[0],
        "source_type": "file",
        "problems": drafts,
    }


@router.post("/confirm", response_model=SheetOut)
def confirm_sheet(
    payload: SheetConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sheet = Sheet(user_id=current_user.id, title=payload.title.strip() or "My DSA Sheet", source_type=payload.source_type)
    db.add(sheet)
    db.flush()

    for idx, item in enumerate(payload.problems):
        name = item.name.strip()
        topic = item.topic.strip() or "General"
        link = item.link.strip()
        source = detect_source_from_link(link)

        verified = find_verified_match(name, link)
        if verified:
            description = verified["description"]
            starter_code = verified["starter_code"]
            test_cases_json = json.dumps(verified["test_cases"])
            reference_solution = verified["reference_solution"]
        else:
            enriched = enrich_problem_with_ai(name, topic, link)
            description = enriched["description"]
            starter_code = enriched["starter_code"]
            test_cases_json = enriched["test_cases_json"]
            reference_solution = ""

        db.add(
            Problem(
                sheet_id=sheet.id,
                order_index=idx,
                name=name,
                topic=topic,
                difficulty=item.difficulty.strip() or "Medium",
                link=link,
                source=source,
                sheet_tag=sheet.title,
                topic_guessed=item.topic_guessed,
                description=description,
                starter_code=starter_code,
                test_cases_json=test_cases_json,
                reference_solution=reference_solution,
            )
        )
    db.commit()
    db.refresh(sheet)
    return sheet
