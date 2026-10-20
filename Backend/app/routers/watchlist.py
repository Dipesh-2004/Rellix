from fastapi import APIRouter, Depends, Path, status
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import User, WatchlistItem
from ..schemas.watchlist import WatchlistAdd, WatchlistOut

router = APIRouter(prefix="/watchlist", tags=["watchlist"])


def _find(db: Session, user: User, tmdb_id: int) -> WatchlistItem | None:
    return db.scalar(
        select(WatchlistItem).where(WatchlistItem.user_id == user.id, WatchlistItem.tmdb_id == tmdb_id)
    )


@router.get("", response_model=list[WatchlistOut])
def list_watchlist(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    stmt = (
        select(WatchlistItem)
        .where(WatchlistItem.user_id == user.id)
        .order_by(WatchlistItem.created_at.desc())
        .limit(200)
    )
    return db.scalars(stmt).all()


@router.get("/ids", response_model=list[int])
def watchlist_ids(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Just the film numbers. The website uses this to know which bookmark buttons to light up."""
    return db.scalars(select(WatchlistItem.tmdb_id).where(WatchlistItem.user_id == user.id)).all()


@router.put("/{tmdb_id}", response_model=WatchlistOut)
def add_to_watchlist(
    payload: WatchlistAdd,
    tmdb_id: int = Path(gt=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Adding a film that is already there is fine: it just returns the one we have.
    existing = _find(db, user, tmdb_id)
    if existing:
        return existing

    item = WatchlistItem(
        user_id=user.id,
        tmdb_id=tmdb_id,
        title=payload.title.strip(),
        year=payload.year,
        poster_url=payload.poster_url,
    )
    db.add(item)
    try:
        db.commit()
    except IntegrityError:
        # Two clicks arrived at the same moment and the other one won. Use theirs.
        db.rollback()
        return _find(db, user, tmdb_id)
    db.refresh(item)
    return item


@router.delete("/{tmdb_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_watchlist(
    tmdb_id: int = Path(gt=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Removing a film that is not there is fine too.
    db.execute(delete(WatchlistItem).where(WatchlistItem.user_id == user.id, WatchlistItem.tmdb_id == tmdb_id))
    db.commit()