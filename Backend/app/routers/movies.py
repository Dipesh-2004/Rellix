from fastapi import APIRouter

from .. import tmdb
from ..schemas.movie import CastMember, MovieCard, MovieDetail

router = APIRouter(prefix="/movies", tags=["movies"])


def _year(date: str | None) -> int | None:
    date = date or ""
    return int(date[:4]) if date[:4].isdigit() else None


def _stars(vote: float | None) -> float | None:
    # TMDB rates out of 10. We show 5 stars in half steps, so 7.8 becomes 4.0 stars.
    return round(vote) / 2 if vote else None


def to_card(m: dict) -> MovieCard:
    """Turn one TMDB movie into the small shape our cards need."""
    return MovieCard(
        id=m["id"],
        title=m.get("title") or "Untitled",
        year=_year(m.get("release_date")),
        poster_url=tmdb.image(m.get("poster_path")),
        stars=_stars(m.get("vote_average")),
    )


# Keep /trending above /{movie_id}, so "trending" is not mistaken for a film number.
@router.get("/trending", response_model=list[MovieCard])
def trending():
    data = tmdb.get("/trending/movie/week")
    return [to_card(m) for m in data["results"][:12]]


@router.get("/{movie_id}", response_model=MovieDetail)
def detail(movie_id: int):
    m = tmdb.get(f"/movie/{movie_id}", {"append_to_response": "credits"}, ttl=3600)
    credits = m.get("credits") or {}

    director = next((c["name"] for c in credits.get("crew", []) if c.get("job") == "Director"), None)
    cast = [
        CastMember(
            id=c["id"],
            name=c["name"],
            character=c.get("character") or None,
            profile_url=tmdb.image(c.get("profile_path"), "w185"),
        )
        for c in credits.get("cast", [])[:12]
    ]

    return MovieDetail(
        id=m["id"],
        title=m.get("title") or "Untitled",
        tagline=m.get("tagline") or None,
        overview=m.get("overview") or None,
        year=_year(m.get("release_date")),
        runtime_min=m.get("runtime") or None,
        genres=[g["name"] for g in m.get("genres", [])],
        poster_url=tmdb.image(m.get("poster_path")),
        backdrop_url=tmdb.image(m.get("backdrop_path"), "w1280"),
        stars=_stars(m.get("vote_average")),
        director=director,
        cast=cast,
    )