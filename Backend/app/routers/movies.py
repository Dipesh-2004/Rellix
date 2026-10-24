from datetime import date, timedelta
from typing import Literal

from fastapi import APIRouter, Query

from .. import tmdb
from ..mixer import fetch_many, interleave
from ..schemas.browse import BrowsePage, Genre
from ..schemas.movie import CastMember, MovieCard, MovieDetail

router = APIRouter(prefix="/movies", tags=["movies"])

# "Trending now" only shows films released in the last RECENT_DAYS days,
# or coming out in the next UPCOMING_DAYS days. Make these numbers bigger or smaller if you like.
RECENT_DAYS = 120
UPCOMING_DAYS = 0


def _year(date_text: str | None) -> int | None:
    date_text = date_text or ""
    return int(date_text[:4]) if date_text[:4].isdigit() else None


def _stars(vote: float | None) -> float | None:
    # TMDB rates out of 10. We show 5 stars in half steps, so 7.8 becomes 4.0 stars.
    return round(vote) / 2 if vote else None


def to_card(m: dict) -> MovieCard:
    """Turn one TMDB movie into the small shape our cards need."""
    return MovieCard(
        id=m["id"],
        title=m.get("title") or "Untitled",
        year=_year(m.get("release_date")),
        release_date=m.get("release_date") or None,
        poster_url=tmdb.image(m.get("poster_path")),
        stars=_stars(m.get("vote_average")),
    )


# Keep /trending, /genres and /browse above /{movie_id}, so they are not mistaken for a film number.
@router.get("/trending", response_model=list[MovieCard])
def trending():
    """What is new and popular right now, across Hollywood and Indian cinema, mixed together."""
    today = date.today()
    newest = (today - timedelta(days=RECENT_DAYS)).isoformat()
    soonest = (today + timedelta(days=UPCOMING_DAYS)).isoformat()

    def window(language: str) -> dict:
        return {
            "with_original_language": language,
            "sort_by": "popularity.desc",
            "include_adult": "false",
            "primary_release_date.gte": newest,
            "primary_release_date.lte": soonest,
        }

    # TMDB's own "trending this week" (two pages), and the most popular new films in each language.
    languages = ["hi", "en", "te", "ta", "ml", "kn"]
    jobs = [
        ("/trending/movie/week", {}, 1800),
        ("/trending/movie/week", {"page": 2}, 1800),
        *[("/discover/movie", window(lang), 1800) for lang in languages],
    ]
    answers = fetch_many(jobs)

    # TMDB's trending list also holds old films. Keep only the recent and upcoming ones.
    trend = [
        m
        for page in answers[:2]
        for m in page.get("results", [])
        if newest <= (m.get("release_date") or "") <= soonest
    ]
    by_language = [a.get("results", []) for a in answers[2:]]

    mixed = interleave([trend, *by_language], limit=12)
    return [to_card(m) for m in mixed]


@router.get("/genres", response_model=list[Genre])
def genres():
    """The list of genres for the filter. It almost never changes, so it is kept for a day."""
    data = tmdb.get("/genre/movie/list", ttl=86400)
    return [Genre(id=g["id"], name=g["name"]) for g in data["genres"]]


@router.get("/browse", response_model=BrowsePage)
def browse(
    genre: int | None = Query(None, gt=0),
    sort: Literal["popular", "top", "new"] = "popular",
    page: int = Query(1, ge=1, le=500),  # TMDB stops at page 500
):
    params: dict = {"page": page, "include_adult": "false"}
    if genre:
        params["with_genres"] = genre

    if sort == "popular":
        params["sort_by"] = "popularity.desc"
    elif sort == "top":
        # Without a minimum vote count, films with a single 10/10 vote would be at the top.
        params["sort_by"] = "vote_average.desc"
        params["vote_count.gte"] = 500
    else:  # new
        # Newest first, but only films already released and with a few votes.
        params["sort_by"] = "primary_release_date.desc"
        params["primary_release_date.lte"] = date.today().isoformat()
        params["vote_count.gte"] = 20

    data = tmdb.get("/discover/movie", params)
    return BrowsePage(
        page=data.get("page", page),
        total_pages=min(data.get("total_pages", 1), 500),
        movies=[to_card(m) for m in data["results"]],
    )


@router.get("/{movie_id}", response_model=MovieDetail)
def detail(movie_id: int):
    m = tmdb.get(f"/movie/{movie_id}", {"append_to_response": "credits"}, ttl=3600)
    credits = m.get("credits") or {}

    # The whole director entry, so we have the name, the number for their page, and their photo.
    director = next((c for c in credits.get("crew", []) if c.get("job") == "Director"), None)
    cast = [
        CastMember(
            id=c["id"],
            name=c["name"],
            character=c.get("character") or None,
            profile_url=tmdb.image(c.get("profile_path"), "w185"),
        )
        for c in credits.get("cast", [])[:12]
    ]

    # Is the film out yet? By its date if it has one, otherwise by TMDB's own status.
    release = m.get("release_date") or None
    released = (release <= date.today().isoformat()) if release else (m.get("status") == "Released")

    return MovieDetail(
        id=m["id"],
        title=m.get("title") or "Untitled",
        tagline=m.get("tagline") or None,
        overview=m.get("overview") or None,
        year=_year(m.get("release_date")),
        release_date=release,
        released=released,
        runtime_min=m.get("runtime") or None,
        genres=[g["name"] for g in m.get("genres", [])],
        poster_url=tmdb.image(m.get("poster_path")),
        backdrop_url=tmdb.image(m.get("backdrop_path"), "w1280"),
        stars=_stars(m.get("vote_average")),
        director=director["name"] if director else None,
        director_id=director["id"] if director else None,
        director_photo_url=tmdb.image(director.get("profile_path"), "w185") if director else None,
        cast=cast,
    )