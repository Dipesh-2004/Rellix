import secrets
import uuid
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import SiteVisit, User
from ..ratelimit import RateLimit
from ..security import utcnow
from .admin import require_admin
from .profiles import optional_user

router = APIRouter(tags=["visits"])

ping_limit = RateLimit("visit_ping", limit=120, window=60)

KEEP_DAYS = 90  # visit records older than this are deleted


def site_today() -> date:
    """Today's date in Nepal time (UTC+5:45), so the day changes at Nepal's midnight."""
    return (utcnow() + timedelta(hours=5, minutes=45)).date()


class PingIn(BaseModel):
    visitor_id: str = Field(pattern=r"^[A-Za-z0-9-]{8,64}$")


@router.post("/visits/ping", dependencies=[Depends(ping_limit)])
def ping(body: PingIn, user: User | None = Depends(optional_user), db: Session = Depends(get_db)):
    """Called by the website on each page. Anyone can call it, signed in or not."""
    now = utcnow()
    day = site_today()

    stmt = pg_insert(SiteVisit).values(
        day=day,
        visitor_id=body.visitor_id,
        user_id=user.id if user else None,
        pages=1,
        first_seen_at=now,
        last_seen_at=now,
    )
    stmt = stmt.on_conflict_do_update(
        constraint="uq_site_visits_day_visitor",
        set_={
            "pages": SiteVisit.pages + 1,
            "last_seen_at": now,
            # If they sign in later the same day, the visit is linked to their account.
            "user_id": func.coalesce(stmt.excluded.user_id, SiteVisit.user_id),
        },
    )
    db.execute(stmt)

    # Now and then, delete visit records that are too old.
    if secrets.randbelow(200) == 0:
        db.execute(delete(SiteVisit).where(SiteVisit.day < day - timedelta(days=KEEP_DAYS)))

    db.commit()
    return {"ok": True}


# ---- For admins only -------------------------------------------------------------------------


class Totals(BaseModel):
    visitors: int  # different browsers
    members: int  # different signed-in members
    anonymous: int  # browsers that were not signed in
    page_views: int


class DayRow(BaseModel):
    day: date
    visitors: int
    members: int
    page_views: int


class VisitedMember(BaseModel):
    id: uuid.UUID
    username: str
    display_name: str | None
    last_seen_at: datetime
    days: int
    page_views: int


class VisitsOut(BaseModel):
    today: Totals
    week: Totals
    month: Totals
    daily: list[DayRow]
    members: list[VisitedMember]


def totals(db: Session, since: date) -> Totals:
    visitors, members, signed_in_browsers, views = db.execute(
        select(
            func.count(func.distinct(SiteVisit.visitor_id)),
            func.count(func.distinct(SiteVisit.user_id)),
            func.count(func.distinct(SiteVisit.visitor_id)).filter(SiteVisit.user_id.is_not(None)),
            func.coalesce(func.sum(SiteVisit.pages), 0),
        ).where(SiteVisit.day >= since)
    ).one()
    return Totals(
        visitors=visitors or 0,
        members=members or 0,
        anonymous=max((visitors or 0) - (signed_in_browsers or 0), 0),
        page_views=int(views or 0),
    )


@router.get("/admin/visits", response_model=VisitsOut)
def visits(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    today = site_today()
    week_start = today - timedelta(days=6)

    rows = db.execute(
        select(
            SiteVisit.day,
            func.count(func.distinct(SiteVisit.visitor_id)),
            func.count(func.distinct(SiteVisit.user_id)),
            func.coalesce(func.sum(SiteVisit.pages), 0),
        )
        .where(SiteVisit.day >= today - timedelta(days=13))
        .group_by(SiteVisit.day)
    ).all()
    by_day = {r[0]: r for r in rows}
    daily = []
    for i in range(14):  # newest first, with zeros for quiet days
        d = today - timedelta(days=i)
        r = by_day.get(d)
        daily.append(
            DayRow(
                day=d,
                visitors=r[1] if r else 0,
                members=r[2] if r else 0,
                page_views=int(r[3]) if r else 0,
            )
        )

    member_rows = db.execute(
        select(
            User,
            func.max(SiteVisit.last_seen_at),
            func.count(func.distinct(SiteVisit.day)),
            func.coalesce(func.sum(SiteVisit.pages), 0),
        )
        .join(SiteVisit, SiteVisit.user_id == User.id)
        .where(SiteVisit.day >= week_start)
        .group_by(User.id)
        .order_by(func.max(SiteVisit.last_seen_at).desc())
        .limit(50)
    ).all()

    return VisitsOut(
        today=totals(db, today),
        week=totals(db, week_start),
        month=totals(db, today - timedelta(days=29)),
        daily=daily,
        members=[
            VisitedMember(
                id=u.id,
                username=u.username,
                display_name=u.display_name,
                last_seen_at=last_seen,
                days=days,
                page_views=int(views),
            )
            for u, last_seen, days, views in member_rows
        ],
    )