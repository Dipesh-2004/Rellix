import random
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import tmdb
from ..db import get_db
from ..models import DiaryEntry, User, WatchlistItem
from ..schemas.movie import MovieCard
from .movies import to_card
from .profiles import optional_user

router = APIRouter(tags=["recommendations"])


class Recommendations(BaseModel):
    personal: bool  # true when the picks come from this member's own taste
    because: list[str]  # the films the picks are based on
    movies: list[MovieCard]


def _fallback(seen: set[int]) -> list[MovieCard]:
    """For visitors and new members with nothing logged yet: well-loved films."""
    data = tmdb.get("/movie/top_rated", ttl=3600)
    picks = [m for m in data["results"] if m["id"] not in seen and m.get("poster_path")]
    return [to_card(m) for m in picks[:12]]


@router.get("/recommendations", response_model=Recommendations)
def recommendations(
    viewer: User | None = Depends(optional_user),
    db: Session = Depends(get_db),
):
    if viewer is None:
        return Recommendations(personal=False, because=[], movies=_fallback(set()))

    # Films this member already logged or saved. Never recommend those again.
    seen = set(db.scalars(select(DiaryEntry.tmdb_id).where(DiaryEntry.user_id == viewer.id)).all())
    seen |= set(db.scalars(select(WatchlistItem.tmdb_id).where(WatchlistItem.user_id == viewer.id)).all())

    # Seeds: films they rated 4 stars or more, newest first. If there are few, add watchlist films.
    liked = db.execute(
        select(DiaryEntry.tmdb_id, DiaryEntry.title)
        .where(DiaryEntry.user_id == viewer.id, DiaryEntry.rating >= 4)
        .order_by(DiaryEntry.watched_on.desc(), DiaryEntry.created_at.desc())
        .limit(30)
    ).all()
    seeds: dict[int, str] = {tmdb_id: title for tmdb_id, title in liked}
    if len(seeds) < 3:
        saved = db.execute(
            select(WatchlistItem.tmdb_id, WatchlistItem.title)
            .where(WatchlistItem.user_id == viewer.id)
            .order_by(WatchlistItem.created_at.desc())
            .limit(10)
        ).all()
        for tmdb_id, title in saved:
            seeds.setdefault(tmdb_id, title)

    if not seeds:
        return Recommendations(personal=False, because=[], movies=_fallback(seen))

    # Each day, each member gets a different, but steady, choice of 3 seeds.
    # So the row changes over time, and as they log more films.
    rng = random.Random(f"{viewer.id}-{date.today().isoformat()}")
    items = list(seeds.items())
    rng.shuffle(items)
    items = items[:3]

    pool: dict[int, list] = {}  # film number -> [score, TMDB data]
    used: list[str] = []
    for tmdb_id, title in items:
        try:
            data = tmdb.get(f"/movie/{tmdb_id}/recommendations", ttl=86400)
        except HTTPException:
            continue  # TMDB doesn't know this film, so skip it
        used.append(title)
        for m in data["results"]:
            if m["id"] in seen or not m.get("poster_path") or m.get("vote_count", 0) < 50:
                continue
            entry = pool.setdefault(m["id"], [0.0, m])
            # A film suggested by several of your seeds scores higher, and so does a well-rated one.
            entry[0] += 1 + m.get("vote_average", 0) / 10

    ranked = sorted(pool.values(), key=lambda p: -p[0])[:12]
    if not ranked:
        return Recommendations(personal=False, because=[], movies=_fallback(seen))

    return Recommendations(personal=True, because=used, movies=[to_card(m) for _, m in ranked])