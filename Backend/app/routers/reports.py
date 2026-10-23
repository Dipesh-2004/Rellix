import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session, aliased

from ..db import get_db
from ..deps import get_current_user
from ..models import DiaryEntry, Report, User
from ..schemas.reports import ReportIn, ReportOut, ResolveIn

router = APIRouter(tags=["reports"])


def require_moderator(me: User = Depends(get_current_user)) -> User:
    if me.role not in ("moderator", "admin"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You don't have access to this page.")
    return me


@router.post("/reviews/{entry_id}/report")
def report_review(
    body: ReportIn,
    entry_id: uuid.UUID,
    me: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = db.get(DiaryEntry, entry_id)
    if entry is None or not entry.review:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that review.")
    if entry.user_id == me.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't report your own review.")

    # Reporting twice does nothing. It is not an error.
    already = db.scalar(select(Report.id).where(Report.entry_id == entry.id, Report.reporter_id == me.id))
    if already is None:
        note = body.note.strip() if body.note else None
        db.add(Report(entry_id=entry.id, reporter_id=me.id, reason=body.reason, note=note or None))
        db.commit()
    return {"ok": True}


@router.get("/admin/reports", response_model=list[ReportOut])
def list_reports(_: User = Depends(require_moderator), db: Session = Depends(get_db)):
    author = aliased(User)
    reporter = aliased(User)
    rows = db.execute(
        select(Report, DiaryEntry, author, reporter)
        .join(DiaryEntry, DiaryEntry.id == Report.entry_id)
        .join(author, author.id == DiaryEntry.user_id)
        .join(reporter, reporter.id == Report.reporter_id)
        .where(Report.status == "open")
        .order_by(Report.created_at.asc())
        .limit(100)
    ).all()

    return [
        ReportOut(
            id=report.id,
            reason=report.reason,
            note=report.note,
            created_at=report.created_at,
            reporter_username=rep.username,
            entry_id=entry.id,
            tmdb_id=entry.tmdb_id,
            title=entry.title,
            author_username=auth.username,
            review=entry.review,
            review_hidden=entry.review_hidden,
        )
        for report, entry, auth, rep in rows
    ]


@router.post("/admin/reports/{report_id}/resolve")
def resolve_report(
    body: ResolveIn,
    report_id: uuid.UUID,
    _: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    report = db.get(Report, report_id)
    if report is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that report.")

    if body.action == "hide":
        entry = db.get(DiaryEntry, report.entry_id)
        if entry is not None:
            entry.review_hidden = True
        # Every open report about this same review is now dealt with.
        db.execute(
            update(Report)
            .where(Report.entry_id == report.entry_id, Report.status == "open")
            .values(status="resolved")
        )
    else:
        report.status = "dismissed"

    db.commit()
    return {"ok": True}