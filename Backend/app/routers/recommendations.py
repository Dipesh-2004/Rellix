import random
from datetime import date, timedelta

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..mixer import INDIAN_LANGUAGES, fetch_many, interleave
from ..models import DiaryEntry, User, WatchlistItem
from ..schemas.movie import MovieCard
from .movies import to_card
from .profiles import optional_user

router = APIRouter(tags=["recommendations"])

ROW_SIZE = 12
SEED_COUNT = 3  # how many of a member's favourite films the picks are based on

# "Fresh" films are the ones released in the last FRESH_DAYS days. Make it bigger or smaller if you like.
FRESH_DAYS = 180

# Languages beyond Hollywood. Nepali is left out because TMDB has too few Nepali films to fill a row.
WORLD_LANGUAGES = ["ko", "ja"]
CLASSIC_LANGUAGES = [*INDIAN_LANGUAGES, *WORLD_LANGUAGES]
FRESH_LANGUAGES = ["en", *CLASSIC_LANGUAGES]


class Recommendations(BaseModel):
    personal: bool  # true when the picks come from this member's own taste
    because: list[str]  # the films the picks are based on
    movies: list[MovieCard]


def _good_films(language: str, page: int = 1, votes: int = 300, rating: float = 7.0):
    """A TMDB question: well-liked, popular films in one language. Mostly established films."""
    return (
        "/discover/movie",
        {
            "with_original_language": language,
            "sort_by": "popularity.desc",
            "include_adult": "false",
            "vote_count.gte": votes,
            "vote_average.gte": rating,
            "page": page,
        },
        3600,
    )


def _fresh_films(language: str):
    """A TMDB question: popular films released recently. New films have few votes, so the bar is low."""
    today = date.today()
    return (
        "/discover/movie",
        {
            "with_original_language": language,
            "sort_by": "popularity.desc",
            "include_adult": "false",
            "primary_release_date.gte": (today - timedelta(days=FRESH_DAYS)).isoformat(),
            "primary_release_date.lte": today.isoformat(),
            "vote_count.gte": 20,
            "vote_average.gte": 6.0,
        },
        1800,
    )


def _fallback(seen: set[int]) -> list[MovieCard]:
    """For visitors and new members with nothing logged yet: a mix of new and well-loved films, from everywhere."""
    jobs = [
        ("/movie/top_rated", {}, 3600),
        *[_fresh_films(lang) for lang in FRESH_LANGUAGES],
        *[
            (
                "/discover/movie",
                {
                    "with_original_language": lang,
                    "sort_by": "vote_average.desc",
                    "include_adult": "false",
                    "vote_count.gte": 300,
                },
                3600,
            )
            for lang in CLASSIC_LANGUAGES
        ],
    ]
    answers = fetch_many(jobs)
    top = answers[0].get("results", [])
    fresh = [a.get("results", []) for a in answers[1 : 1 + len(FRESH_LANGUAGES)]]
    classics = [a.get("results", []) for a in answers[1 + len(FRESH_LANGUAGES) :]]

    # New films first, then a well-loved one, taking turns across languages.
    mixed = interleave([*fresh[:1], top, *fresh[1:], *classics], ROW_SIZE, skip=seen)
    return [to_card(m) for m in mixed]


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

    # Seeds: the films they rated highest (4 stars or more), best first, newest first among equals.
    # No random choice here, so the same member gets the same picks until their own taste changes.
    liked = db.execute(
        select(DiaryEntry.tmdb_id, DiaryEntry.title)
        .where(DiaryEntry.user_id == viewer.id, DiaryEntry.rating >= 4)
        .order_by(DiaryEntry.rating.desc(), DiaryEntry.watched_on.desc(), DiaryEntry.created_at.desc())
        .limit(30)
    ).all()
    seeds: dict[int, str] = {tmdb_id: title for tmdb_id, title in liked}
    if len(seeds) < SEED_COUNT:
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

    items = list(seeds.items())[:SEED_COUNT]

    # Once a week, the order of the languages and the page of well-loved films change.
    # In between, the same member sees the same row.
    iso = date.today().isocalendar()
    rng = random.Random(f"{viewer.id}-{iso.year}-W{iso.week}")

    # Round 1, all at once: "films like this" and the film's own details for each seed,
    # good films in every language, and fresh releases in every language.
    jobs = [
        *[(f"/movie/{tmdb_id}/recommendations", {}, 86400) for tmdb_id, _ in items],
        *[(f"/movie/{tmdb_id}", {}, 3600) for tmdb_id, _ in items],
        *[_good_films(lang, page=rng.randint(1, 2)) for lang in CLASSIC_LANGUAGES],
        *[_fresh_films(lang) for lang in FRESH_LANGUAGES],
    ]
    answers = fetch_many(jobs)
    n = len(items)
    similar_answers = answers[:n]
    detail_answers = answers[n : 2 * n]
    classic_answers = answers[2 * n : 2 * n + len(CLASSIC_LANGUAGES)]
    fresh_answers = answers[2 * n + len(CLASSIC_LANGUAGES) :]

    classic_lists = [a.get("results", []) for a in classic_answers]
    fresh_lists = [a.get("results", []) for a in fresh_answers]
    rng.shuffle(classic_lists)  # so the languages take turns in a different order each week
    rng.shuffle(fresh_lists)

    # A: films similar to the seeds, in any language. A film suggested by several seeds scores higher.
    pool: dict[int, list] = {}
    used: list[str] = []
    for (_, title), data in zip(items, similar_answers):
        results = data.get("results", [])
        if not results:
            continue
        used.append(title)
        for m in results:
            if m["id"] in seen or not m.get("poster_path") or m.get("vote_count", 0) < 50:
                continue
            entry = pool.setdefault(m["id"], [0.0, m])
            entry[0] += 1 + m.get("vote_average", 0) / 10
    similar = [m for _, m in sorted(pool.values(), key=lambda p: -p[0])]

    # B: good films in the same (non-English) languages as the films this member liked.
    seed_languages = []
    for d in detail_answers:
        lang = d.get("original_language")
        if lang and lang != "en" and lang not in seed_languages:
            seed_languages.append(lang)
    own_language_lists: list[list[dict]] = []
    if seed_languages:
        more = fetch_many([_good_films(lang, page=rng.randint(1, 3), votes=100, rating=6.5) for lang in seed_languages])
        own_language_lists = [a.get("results", []) for a in more]
    same_language = interleave(own_language_lists, 8, skip=seen)

    # C: well-loved films from India, Korea and Japan, so the row is never Hollywood only.
    classics = interleave(classic_lists, 8, skip=seen)

    # D: fresh releases from every language, so the row is never only old films.
    fresh = interleave(fresh_lists, 8, skip=seen)

    if not similar and not same_language:
        return Recommendations(personal=False, because=[], movies=_fallback(seen))

    # Mix the four groups in turn: similar, fresh, same language, well-loved films.
    mixed = interleave([similar, fresh, same_language, classics], ROW_SIZE, skip=seen)
    return Recommendations(personal=True, because=used, movies=[to_card(m) for m in mixed])