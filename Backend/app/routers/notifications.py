import uuid
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..mixer import fetch_many
from ..models import Interest, Notification, User
from ..notify import notify

router = APIRouter(prefix="/notifications", tags=["notifications"])

LIMIT = 20


class NotificationOut(BaseModel):
    id: uuid.UUID
    kind: str
    message: str
    link: str
    read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationList(BaseModel):
    unread: int
    items: list[NotificationOut]


def _released(m: dict, today: date) -> bool:
    text = m.get("release_date")
    try:
        release = date.fromisoformat(text) if text else None
    except ValueError:
        release = None
    if release is not None:
        return release <= today
    return m.get("status") == "Released"


def _sync_releases(db: Session, me: User) -> None:
    """Films you pressed Interested on that are now out become a notification, and leave your Interested list."""
    today = date.today()
    rows = list(
        db.scalars(
            select(Interest).where(
                Interest.user_id == me.id,
                (Interest.release_date.is_(None)) | (Interest.release_date <= today),
            )
        ).all()
    )
    if not rows:
        return
    try:
        answers = fetch_many([(f"/movie/{r.tmdb_id}", {}, 3600) for r in rows])
    except HTTPException:
        return  # TMDB did not answer. Try again next time.
    changed = False
    for row, m in zip(rows, answers):
        if m and _released(m, today):
            notify(db, me.id, "released", f"{row.title} is out now", f"/movie/{row.tmdb_id}", row.tmdb_id)
            db.delete(row)
            changed = True
    if changed:
        db.commit()


@router.get("", response_model=NotificationList)
def list_notifications(me: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _sync_releases(db, me)
    items = db.scalars(
        select(Notification)
        .where(Notification.user_id == me.id)
        .order_by(Notification.created_at.desc())
        .limit(LIMIT)
    ).all()
    unread = db.scalar(
        select(func.count()).select_from(Notification).where(Notification.user_id == me.id, Notification.read.is_(False))
    )
    return NotificationList(unread=unread or 0, items=[NotificationOut.model_validate(n) for n in items])


@router.post("/read-all", status_code=204)
def read_all(me: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.execute(update(Notification).where(Notification.user_id == me.id, Notification.read.is_(False)).values(read=True))
    db.commit()