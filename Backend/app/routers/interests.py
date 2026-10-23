from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Path, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .. import tmdb
from ..db import get_db
from ..deps import get_current_user
from ..mixer import fetch_many
from ..models import Interest, User
from ..schemas.interests import InterestOut

router = APIRouter(prefix="/interests", tags=["interests"])

MAX_INTERESTS = 200


def _parse(text: str | None) -> date | None:
    try:
        return date.fromisoformat(text) if text else None
    except ValueError:
        return None


def _is_released(m: dict, today: date) -> bool:
    release = _parse(m.get("release_date"))
    if release is not None:
        return release <= today
    # No date from TMDB: trust its own status.
    return m.get("status") == "Released"


@router.get("", response_model=list[InterestOut])
def list_interests(me: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Your films that are still to come. Films that have been released are removed here."""
    today = date.today()
    rows = list(db.scalars(select(Interest).where(Interest.user_id == me.id).limit(MAX_INTERESTS)).all())

    keep: list[Interest] = []
    if rows:
        try:
            answers = fetch_many([(f"/movie/{r.tmdb_id}", {}, 3600) for r in rows])
        except HTTPException:
            answers = [{} for _ in rows]  # TMDB did not answer. Show what we saved.

        for row, m in zip(rows, answers):
            if not m:
                keep.append(row)
                continue
            if _is_released(m, today):
                db.delete(row)  # the film is out now, so it leaves this list
                continue
            # Keep the date current, in case the studio moved it.
            row.release_date = _parse(m.get("release_date"))
            row.title = m.get("title") or row.title
            row.poster_url = tmdb.image(m.get("poster_path")) or row.poster_url
            keep.append(row)
        db.commit()

    keep.sort(key=lambda r: (r.release_date is None, r.release_date or date.max))
    return [InterestOut.model_validate(r) for r in keep]


@router.get("/ids", response_model=list[int])
def interest_ids(me: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Just the film numbers, so a film page can show whether you are interested."""
    today = date.today()
    return list(
        db.scalars(
            select(Interest.tmdb_id).where(
                Interest.user_id == me.id,
                or_(Interest.release_date.is_(None), Interest.release_date > today),
            )
        ).all()
    )


@router.get("/count/{tmdb_id}")
def interest_count(tmdb_id: int = Path(gt=0), db: Session = Depends(get_db)):
    """How many members are waiting for this film. Anyone can see this number, signed in or not."""
    today = date.today()
    n = db.scalar(
        select(func.count())
        .select_from(Interest)
        .where(
            Interest.tmdb_id == tmdb_id,
            or_(Interest.release_date.is_(None), Interest.release_date > today),
        )
    )
    return {"count": n or 0}


@router.put("/{tmdb_id}", response_model=InterestOut)
def add_interest(
    tmdb_id: int = Path(gt=0),
    me: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Ask TMDB, so the date we keep is the real one and not something the browser claims.
    m = tmdb.get(f"/movie/{tmdb_id}", ttl=3600)
    if _is_released(m, date.today()):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This film is already out. You can log it in your diary.")

    row = db.get(Interest, (me.id, tmdb_id))
    if row is None:
        count = db.scalar(select(func.count()).select_from(Interest).where(Interest.user_id == me.id)) or 0
        if count >= MAX_INTERESTS:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can follow up to 200 upcoming films.")
        release = _parse(m.get("release_date"))
        row = Interest(
            user_id=me.id,
            tmdb_id=tmdb_id,
            title=m.get("title") or "Untitled",
            year=release.year if release else None,
            poster_url=tmdb.image(m.get("poster_path")),
            release_date=release,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
    return InterestOut.model_validate(row)


@router.delete("/{tmdb_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_interest(
    tmdb_id: int = Path(gt=0),
    me: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.get(Interest, (me.id, tmdb_id))
    if row is not None:
        db.delete(row)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)