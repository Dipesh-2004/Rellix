import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Notification


def notify(
    db: Session,
    user_id: uuid.UUID,
    kind: str,
    message: str,
    link: str,
    tmdb_id: int | None = None,
) -> None:
    """Add a notification. The same message to the same person is never added twice, so
    following and unfollowing (or liking and unliking) again and again does not fill the bell.
    The caller does db.commit()."""
    already = db.scalar(
        select(Notification.id).where(
            Notification.user_id == user_id,
            Notification.kind == kind,
            Notification.message == message,
            Notification.link == link,
        )
    )
    if already:
        return
    db.add(Notification(user_id=user_id, kind=kind, message=message[:300], link=link, tmdb_id=tmdb_id))