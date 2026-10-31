from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import Follow, User
from ..notify import notify
from ..schemas.profile import FollowOut

router = APIRouter(prefix="/users/{username}/follow", tags=["follows"])


def find_target(db: Session, username: str, me: User) -> User:
    target = db.scalar(select(User).where(func.lower(User.username) == username.lower()))
    if target is None or target.status != "active":
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that member.")
    if target.id == me.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't follow yourself.")
    if target.is_private:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This member's profile is private.")
    return target


def result(db: Session, target: User, me: User) -> FollowOut:
    followers = db.scalar(select(func.count()).select_from(Follow).where(Follow.followed_id == target.id)) or 0
    return FollowOut(followers=followers, i_follow=db.get(Follow, (me.id, target.id)) is not None)


@router.put("", response_model=FollowOut)
def follow(username: str, me: User = Depends(get_current_user), db: Session = Depends(get_db)):
    target = find_target(db, username, me)
    # Only a new follow tells the member. Pressing Follow again changes nothing.
    if db.get(Follow, (me.id, target.id)) is None:
        db.add(Follow(follower_id=me.id, followed_id=target.id))
        notify(
            db,
            target.id,
            "follow",
            f"{me.display_name or me.username} started following you",
            f"/u/{me.username}",
        )
        db.commit()
    return result(db, target, me)


@router.delete("", response_model=FollowOut)
def unfollow(username: str, me: User = Depends(get_current_user), db: Session = Depends(get_db)):
    target = find_target(db, username, me)
    existing = db.get(Follow, (me.id, target.id))
    if existing is not None:
        db.delete(existing)
        db.commit()
    return result(db, target, me)