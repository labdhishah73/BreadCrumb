from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Problem, Sheet, User
from app.schemas import ImportedProblemDraft, SheetConfirmRequest, SheetImportTextRequest, SheetOut
from app.services.sheet_importer import extract_text_from_upload, import_from_text_or_url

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
        db.add(
            Problem(
                sheet_id=sheet.id,
                order_index=idx,
                name=item.name.strip(),
                topic=item.topic.strip() or "General",
                difficulty=item.difficulty.strip() or "Medium",
                link=item.link.strip(),
                topic_guessed=item.topic_guessed,
                description=f"Imported problem: {item.name.strip()}.\n\nLink: {item.link or 'N/A'}",
                starter_code="def solve(*args):\n    # Write your solution here\n    pass\n",
            )
        )
    db.commit()
    db.refresh(sheet)
    return sheet
