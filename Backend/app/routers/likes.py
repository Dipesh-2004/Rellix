import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import DiaryEntry, ReviewLike, User
from ..notify import notify

router = APIRouter(prefix="/reviews", tags=["likes"])


class LikeOut(BaseModel):
    likes: int
    liked: bool


def _likeable_review(db: Session, entry_id: uuid.UUID) -> DiaryEntry:
    """A review can be liked only if it has text and its author is active and public.
    Anything else looks like "not found", so private reviews can't be discovered."""
    entry = db.get(DiaryEntry, entry_id)
    author = db.get(User, entry.user_id) if entry else None
    if entry is None or not entry.review or author is None or author.status != "active" or author.is_private:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Review not found.")
    return entry


def _count(db: Session, entry_id: uuid.UUID) -> int:
    return db.scalar(select(func.count()).select_from(ReviewLike).where(ReviewLike.entry_id == entry_id)) or 0


@router.put("/{entry_id}/like", response_model=LikeOut)
def like_review(
    entry_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _likeable_review(db, entry_id)
    if entry.user_id == user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can't like your own review.")

    # Liking twice is fine: it just stays liked. Only a new like tells the author.
    if db.get(ReviewLike, (user.id, entry_id)) is None:
        try:
            db.add(ReviewLike(user_id=user.id, entry_id=entry_id))
            notify(
                db,
                entry.user_id,
                "like",
                f"{user.display_name or user.username} liked your review",
                f"/movie/{entry.tmdb_id}",
                entry.tmdb_id,
            )
            db.commit()
        except IntegrityError:
            db.rollback()  # two clicks at the same moment; the other one won
    return LikeOut(likes=_count(db, entry_id), liked=True)


@router.delete("/{entry_id}/like", response_model=LikeOut)
def unlike_review(
    entry_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _likeable_review(db, entry_id)
    like = db.get(ReviewLike, (user.id, entry_id))
    if like is not None:
        db.delete(like)
        db.commit()
    return LikeOut(likes=_count(db, entry_id), liked=False)