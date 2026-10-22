from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import bearer, get_current_user
from ..models import DiaryEntry, Follow, User
from ..schemas.diary import DiaryOut
from ..schemas.profile import ProfileOut, ProfileStats

router = APIRouter(prefix="/users", tags=["profiles"])


def optional_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User | None:
    """Visitors who are not signed in are fine. But a token that is present and bad gets a 401,
    so the website can renew it and try again instead of treating the owner as a stranger."""
    if creds is None:
        return None
    return get_current_user(creds, db)


@router.get("/{username}", response_model=ProfileOut)
def read_profile(
    username: str,
    viewer: User | None = Depends(optional_user),
    db: Session = Depends(get_db),
):
    user = db.scalar(select(User).where(func.lower(User.username) == username.lower()))
    if user is None or user.status != "active":
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that member.")

    is_you = viewer is not None and viewer.id == user.id
    hidden = user.is_private and not is_you

    stats = None
    recent = None
    followers = None
    following = None
    i_follow = False
    if not hidden:
        films, average = db.execute(
            select(func.count(DiaryEntry.id), func.avg(DiaryEntry.rating)).where(DiaryEntry.user_id == user.id)
        ).one()
        this_year = db.scalar(
            select(func.count(DiaryEntry.id)).where(
                DiaryEntry.user_id == user.id,
                DiaryEntry.watched_on >= date(date.today().year, 1, 1),
            )
        )
        stats = ProfileStats(
            films=films,
            average_rating=round(float(average), 1) if average is not None else None,
            this_year=this_year or 0,
        )
        entries = db.scalars(
            select(DiaryEntry)
            .where(DiaryEntry.user_id == user.id)
            .order_by(DiaryEntry.watched_on.desc(), DiaryEntry.created_at.desc())
            .limit(8)
        ).all()
        recent = [DiaryOut.model_validate(e) for e in entries]

        followers = db.scalar(select(func.count()).select_from(Follow).where(Follow.followed_id == user.id)) or 0
        following = db.scalar(select(func.count()).select_from(Follow).where(Follow.follower_id == user.id)) or 0
        if viewer is not None and not is_you:
            i_follow = db.get(Follow, (viewer.id, user.id)) is not None

    return ProfileOut(
        username=user.username,
        display_name=user.display_name,
        avatar_url=user.avatar_url,
        bio=user.bio,
        joined=user.created_at,
        is_private=user.is_private,
        is_you=is_you,
        stats=stats,
        recent=recent,
        followers=followers,
        following=following,
        i_follow=i_follow,
    )