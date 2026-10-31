import uuid
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import DiaryEntry, ReviewComment, ReviewLike, User
from ..notify import notify
from ..security import utcnow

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


# ---- Comments under a review -----------------------------------------------------------------
# Only signed-in members can read or write them.


class CommentIn(BaseModel):
    body: str = Field(max_length=2000)


class CommentOut(BaseModel):
    id: uuid.UUID
    username: str
    display_name: str | None
    body: str
    created_at: datetime
    can_delete: bool


def _commentable_review(db: Session, entry_id: uuid.UUID) -> DiaryEntry:
    entry = _likeable_review(db, entry_id)
    if entry.review_hidden:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Review not found.")
    return entry


def _can_delete(viewer: User, comment: ReviewComment, entry: DiaryEntry) -> bool:
    """You can delete your own comment. The review's author can delete any comment under it.
    Moderators and admins can delete any."""
    return (
        comment.user_id == viewer.id
        or entry.user_id == viewer.id
        or viewer.role in ("admin", "moderator")
    )


def _comment_out(comment: ReviewComment, author: User, viewer: User, entry: DiaryEntry) -> CommentOut:
    return CommentOut(
        id=comment.id,
        username=author.username,
        display_name=author.display_name,
        body=comment.body,
        created_at=comment.created_at,
        can_delete=_can_delete(viewer, comment, entry),
    )


@router.get("/{entry_id}/comments", response_model=list[CommentOut])
def list_comments(
    entry_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _commentable_review(db, entry_id)
    rows = db.execute(
        select(ReviewComment, User)
        .join(User, User.id == ReviewComment.user_id)
        .where(ReviewComment.entry_id == entry_id, User.status == "active")
        .order_by(ReviewComment.created_at.asc())
        .limit(200)
    ).all()
    return [_comment_out(c, author, user, entry) for c, author in rows]


@router.post("/{entry_id}/comments", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
def add_comment(
    entry_id: uuid.UUID,
    body: CommentIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _commentable_review(db, entry_id)

    text = body.body.strip()
    if not text:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Write something first.")
    if len(text) > 500:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Comments can be up to 500 characters.")

    # A small brake against spam: at most 5 comments a minute.
    recent = (
        db.scalar(
            select(func.count())
            .select_from(ReviewComment)
            .where(ReviewComment.user_id == user.id, ReviewComment.created_at > utcnow() - timedelta(seconds=60))
        )
        or 0
    )
    if recent >= 5:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "You're commenting too fast. Wait a moment.")

    comment = ReviewComment(entry_id=entry_id, user_id=user.id, body=text)
    db.add(comment)
    if entry.user_id != user.id:
        notify(
            db,
            entry.user_id,
            "comment",
            f"{user.display_name or user.username} commented on your review",
            f"/movie/{entry.tmdb_id}",
            entry.tmdb_id,
        )
    db.commit()
    db.refresh(comment)
    return _comment_out(comment, user, user, entry)


@router.delete("/{entry_id}/comments/{comment_id}")
def delete_comment(
    entry_id: uuid.UUID,
    comment_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _commentable_review(db, entry_id)
    comment = db.get(ReviewComment, comment_id)
    if comment is None or comment.entry_id != entry_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found.")
    if not _can_delete(user, comment, entry):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can't delete this comment.")
    db.delete(comment)
    db.commit()
    return {"ok": True}