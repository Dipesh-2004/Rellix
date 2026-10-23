from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import DiaryEntry, Follow, ReviewLike, User
from ..schemas.feed import FeedMember, FeedOut, FeedReview
from .profiles import optional_user

router = APIRouter(prefix="/community", tags=["community"])


@router.get("", response_model=FeedOut)
def community_feed(
    following: bool = False,
    viewer: User | None = Depends(optional_user),
    db: Session = Depends(get_db),
):
    # Newest written reviews. Only from active members with a public profile, and not hidden.
    like_count = func.count(ReviewLike.user_id).label("likes")
    query = (
        select(DiaryEntry, User, like_count)
        .join(User, User.id == DiaryEntry.user_id)
        .outerjoin(ReviewLike, ReviewLike.entry_id == DiaryEntry.id)
        .where(
            User.status == "active",
            User.is_private.is_(False),
            DiaryEntry.review.is_not(None),
            DiaryEntry.review_hidden.is_(False),
        )
    )
    # "Following" shows only the people you follow. Signed-out visitors follow nobody.
    if following:
        if viewer is None:
            query = query.where(False)
        else:
            query = query.where(User.id.in_(select(Follow.followed_id).where(Follow.follower_id == viewer.id)))

    rows = db.execute(query.group_by(DiaryEntry.id, User.id).order_by(DiaryEntry.created_at.desc()).limit(12)).all()

    # Which of these reviews did the viewer already like?
    liked_ids: set = set()
    if viewer is not None and rows:
        liked_ids = set(
            db.scalars(
                select(ReviewLike.entry_id).where(
                    ReviewLike.user_id == viewer.id,
                    ReviewLike.entry_id.in_([entry.id for entry, _, _ in rows]),
                )
            ).all()
        )

    reviews = [
        FeedReview(
            id=entry.id,
            username=author.username,
            display_name=author.display_name,
            tmdb_id=entry.tmdb_id,
            title=entry.title,
            year=entry.year,
            poster_url=entry.poster_url,
            rating=entry.rating,
            review=entry.review,
            watched_on=entry.watched_on,
            created_at=entry.created_at,
            likes=likes,
            liked=entry.id in liked_ids,
        )
        for entry, author, likes in rows
    ]

    # The most active public members, by how many films they logged.
    films = func.count(DiaryEntry.id).label("films")
    member_rows = db.execute(
        select(User, films)
        .join(DiaryEntry, DiaryEntry.user_id == User.id)
        .where(User.status == "active", User.is_private.is_(False))
        .group_by(User.id)
        .order_by(films.desc(), User.created_at.asc())
        .limit(8)
    ).all()

    members = [
        FeedMember(username=u.username, display_name=u.display_name, bio=u.bio, films=n)
        for u, n in member_rows
    ]

    return FeedOut(reviews=reviews, members=members)