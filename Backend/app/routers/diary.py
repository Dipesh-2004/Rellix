import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import DiaryEntry, User
from ..schemas.diary import DiaryCreate, DiaryOut, DiaryUpdate

router = APIRouter(prefix="/diary", tags=["diary"])


def _own_entry(db: Session, user: User, entry_id: uuid.UUID) -> DiaryEntry:
    entry = db.get(DiaryEntry, entry_id)
    # A member can only touch their own entries. Someone else's entry looks like "not found".
    if entry is None or entry.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Diary entry not found.")
    return entry


@router.get("", response_model=list[DiaryOut])
def list_entries(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = (
        select(DiaryEntry)
        .where(DiaryEntry.user_id == user.id)
        .order_by(DiaryEntry.watched_on.desc(), DiaryEntry.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(stmt).all()


@router.post("", response_model=DiaryOut, status_code=status.HTTP_201_CREATED)
def create_entry(
    payload: DiaryCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = DiaryEntry(
        user_id=user.id,
        tmdb_id=payload.tmdb_id,
        title=payload.title.strip(),
        year=payload.year,
        poster_url=payload.poster_url,
        rating=payload.rating,
        review=(payload.review or "").strip() or None,
        watched_on=payload.watched_on or date.today(),
        rewatch=payload.rewatch,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.patch("/{entry_id}", response_model=DiaryOut)
def update_entry(
    entry_id: uuid.UUID,
    payload: DiaryUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _own_entry(db, user, entry_id)
    for name in payload.model_fields_set:
        value = getattr(payload, name)
        if value is None and name in ("watched_on", "rewatch"):
            continue  # these two can't be empty
        if name == "review":
            value = (value or "").strip() or None
        setattr(entry, name, value)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(
    entry_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _own_entry(db, user, entry_id)
    db.delete(entry)
    db.commit()