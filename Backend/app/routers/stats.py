from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import DiaryEntry, User

router = APIRouter(tags=["stats"])


class SiteStats(BaseModel):
    members: int
    films_logged: int
    average_rating: float | None


@router.get("/stats", response_model=SiteStats)
def site_stats(db: Session = Depends(get_db)):
    """Totals for the whole site. Only counts, never anything about one person."""
    members = db.scalar(select(func.count(User.id)).where(User.status == "active")) or 0
    films_logged = db.scalar(select(func.count(DiaryEntry.id))) or 0
    average = db.scalar(select(func.avg(DiaryEntry.rating)))
    return SiteStats(
        members=members,
        films_logged=films_logged,
        average_rating=round(float(average), 1) if average is not None else None,
    )