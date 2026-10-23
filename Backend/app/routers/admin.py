import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select, true, update
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import DiaryEntry, RefreshToken, Report, User
from ..schemas.admin import (
    AdminEntry,
    HiddenIn,
    MemberDetail,
    MemberRow,
    MembersOut,
    OverviewOut,
    RoleIn,
    StatusIn,
)
from ..security import utcnow
from .reports import require_moderator

router = APIRouter(prefix="/admin", tags=["admin"])

PAGE_SIZE = 25


def require_admin(me: User = Depends(get_current_user)) -> User:
    if me.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only admins can do this.")
    return me


def find_member(db: Session, username: str) -> User:
    user = db.scalar(select(User).where(func.lower(User.username) == username.lower()))
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that member.")
    return user


def film_count():
    return (
        select(func.count(DiaryEntry.id)).where(DiaryEntry.user_id == User.id).correlate(User).scalar_subquery()
    )


def review_count():
    return (
        select(func.count(DiaryEntry.id))
        .where(DiaryEntry.user_id == User.id, DiaryEntry.review.is_not(None))
        .correlate(User)
        .scalar_subquery()
    )


def to_row(user: User, films: int, reviews: int) -> dict:
    return dict(
        id=user.id,
        username=user.username,
        email=user.email,
        display_name=user.display_name,
        role=user.role,
        status=user.status,
        is_private=user.is_private,
        via_google=user.google_sub is not None,
        joined=user.created_at,
        last_login_at=user.last_login_at,
        films=films or 0,
        reviews=reviews or 0,
    )


@router.get("/overview", response_model=OverviewOut)
def overview(_: User = Depends(require_moderator), db: Session = Depends(get_db)):
    now = utcnow()
    members = db.scalar(select(func.count(User.id)).where(User.status != "deleted")) or 0
    new_today = db.scalar(select(func.count(User.id)).where(User.created_at >= now - timedelta(days=1))) or 0
    new_week = db.scalar(select(func.count(User.id)).where(User.created_at >= now - timedelta(days=7))) or 0
    suspended = db.scalar(select(func.count(User.id)).where(User.status == "suspended")) or 0
    films = db.scalar(select(func.count(DiaryEntry.id))) or 0
    reviews = db.scalar(select(func.count(DiaryEntry.id)).where(DiaryEntry.review.is_not(None))) or 0
    open_reports = db.scalar(select(func.count(Report.id)).where(Report.status == "open")) or 0
    return OverviewOut(
        members=members,
        new_today=new_today,
        new_week=new_week,
        suspended=suspended,
        films=films,
        reviews=reviews,
        open_reports=open_reports,
    )


@router.get("/members", response_model=MembersOut)
def list_members(
    q: str = "",
    page: int = Query(1, ge=1),
    _: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    text = q.strip()
    cond = (
        or_(User.username.icontains(text, autoescape=True), User.email.icontains(text, autoescape=True))
        if text
        else true()
    )
    total = db.scalar(select(func.count(User.id)).where(cond)) or 0
    rows = db.execute(
        select(User, film_count(), review_count())
        .where(cond)
        .order_by(User.created_at.desc())
        .limit(PAGE_SIZE)
        .offset((page - 1) * PAGE_SIZE)
    ).all()
    return MembersOut(
        items=[MemberRow(**to_row(u, f, r)) for u, f, r in rows],
        total=total,
        page_size=PAGE_SIZE,
    )


@router.get("/members/{username}", response_model=MemberDetail)
def member_detail(username: str, _: User = Depends(require_moderator), db: Session = Depends(get_db)):
    user = find_member(db, username)
    films = db.scalar(select(func.count(DiaryEntry.id)).where(DiaryEntry.user_id == user.id)) or 0
    reviews = (
        db.scalar(
            select(func.count(DiaryEntry.id)).where(DiaryEntry.user_id == user.id, DiaryEntry.review.is_not(None))
        )
        or 0
    )

    entries = None
    if not user.is_private:
        found = db.scalars(
            select(DiaryEntry)
            .where(DiaryEntry.user_id == user.id)
            .order_by(DiaryEntry.watched_on.desc(), DiaryEntry.created_at.desc())
            .limit(30)
        ).all()
        entries = [AdminEntry.model_validate(e) for e in found]

    return MemberDetail(**to_row(user, films, reviews), bio=user.bio, entries=entries)


@router.post("/members/{username}/status")
def set_status(
    username: str,
    body: StatusIn,
    me: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = find_member(db, username)
    if target.id == me.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't suspend yourself.")
    if target.role == "admin" and body.status == "suspended":
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Admins can't be suspended. Change their role first."
        )
    if target.status == "deleted":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This account was deleted.")

    target.status = body.status
    if body.status == "suspended":
        # End every sign-in this member has, so they are out right away.
        db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == target.id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=utcnow())
        )
    db.commit()
    return {"status": target.status}


@router.post("/members/{username}/role")
def set_role(
    username: str,
    body: RoleIn,
    me: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = find_member(db, username)
    if target.id == me.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't change your own role.")
    target.role = body.role
    db.commit()
    return {"role": target.role}


@router.post("/reviews/{entry_id}/hidden")
def set_review_hidden(
    entry_id: uuid.UUID,
    body: HiddenIn,
    _: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    entry = db.get(DiaryEntry, entry_id)
    if entry is None or not entry.review:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that review.")

    entry.review_hidden = body.hidden
    if body.hidden:
        # Reports about this review are dealt with now.
        db.execute(
            update(Report).where(Report.entry_id == entry.id, Report.status == "open").values(status="resolved")
        )
    db.commit()
    return {"hidden": entry.review_hidden}