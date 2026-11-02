from fastapi import APIRouter, Depends, Path
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import DiaryEntry, ReviewComment, ReviewLike, User
from ..schemas.community import CommunityOut, ReviewOut
from .profiles import optional_user

router = APIRouter(prefix="/movies/{tmdb_id}/community", tags=["community"])


@router.get("", response_model=CommunityOut)
def community(
    tmdb_id: int = Path(gt=0),
    viewer: User | None = Depends(optional_user),
    db: Session = Depends(get_db),
):
    # Ratings: counted from every active member, as plain numbers. Nobody can be identified from them.
    counts = db.execute(
        select(DiaryEntry.rating, func.count(DiaryEntry.id))
        .join(User, User.id == DiaryEntry.user_id)
        .where(DiaryEntry.tmdb_id == tmdb_id, User.status == "active", DiaryEntry.rating.is_not(None))
        .group_by(DiaryEntry.rating)
    ).all()

    distribution = [0] * 10
    total = 0
    weighted = 0.0
    for rating, n in counts:
        distribution[int(round(rating * 2)) - 1] += n
        total += n
        weighted += rating * n

    # Reviews are for signed-in members only. A visitor gets an empty list, so no review text
    # leaves the server for them, even if they ask the address directly.
    # Only reviews from members whose profile is public, and not hidden by a moderator.
    # Most liked first, then newest.
    rows = []
    if viewer is not None:
        like_count = func.count(ReviewLike.user_id).label("likes")
        rows = db.execute(
            select(DiaryEntry, User, like_count)
            .join(User, User.id == DiaryEntry.user_id)
            .outerjoin(ReviewLike, ReviewLike.entry_id == DiaryEntry.id)
            .where(
                DiaryEntry.tmdb_id == tmdb_id,
                User.status == "active",
                User.is_private.is_(False),
                DiaryEntry.review.is_not(None),
                DiaryEntry.review_hidden.is_(False),
            )
            .group_by(DiaryEntry.id, User.id)
            .order_by(like_count.desc(), DiaryEntry.created_at.desc())
            .limit(6)
        ).all()

    # Which of these reviews did the viewer already like, and how many replies does each have?
    liked_ids: set = set()
    comment_counts: dict = {}
    if viewer is not None and rows:
        entry_ids = [entry.id for entry, _, _ in rows]
        liked_ids = set(
            db.scalars(
                select(ReviewLike.entry_id).where(
                    ReviewLike.user_id == viewer.id,
                    ReviewLike.entry_id.in_(entry_ids),
                )
            ).all()
        )
        comment_counts = dict(
            db.execute(
                select(ReviewComment.entry_id, func.count(ReviewComment.id))
                .where(ReviewComment.entry_id.in_(entry_ids))
                .group_by(ReviewComment.entry_id)
            ).all()
        )

    reviews = [
        ReviewOut(
            id=entry.id,
            username=author.username,
            display_name=author.display_name,
            rating=entry.rating,
            review=entry.review,
            watched_on=entry.watched_on,
            rewatch=entry.rewatch,
            created_at=entry.created_at,
            likes=likes,
            liked=entry.id in liked_ids,
            comments=comment_counts.get(entry.id, 0),
        )
        for entry, author, likes in rows
    ]

    # What the person looking at the page gave this film, if they are signed in.
    you_logged = False
    your_rating = None
    if viewer is not None:
        mine = db.scalar(
            select(DiaryEntry)
            .where(DiaryEntry.user_id == viewer.id, DiaryEntry.tmdb_id == tmdb_id)
            .order_by(DiaryEntry.watched_on.desc(), DiaryEntry.created_at.desc())
            .limit(1)
        )
        if mine is not None:
            you_logged = True
            your_rating = mine.rating

    return CommunityOut(
        count=total,
        average=round(weighted / total, 1) if total else None,
        distribution=distribution,
        reviews=reviews,
        you_logged=you_logged,
        your_rating=your_rating,
    )