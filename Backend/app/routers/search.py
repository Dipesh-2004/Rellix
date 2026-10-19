from typing import Literal

from fastapi import APIRouter, Query

from .. import tmdb
from ..schemas.movie import PersonCard, SearchResults
from .movies import to_card

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=SearchResults)
def search(
    q: str = Query(..., min_length=1, max_length=100, description="What to look for"),
    kind: Literal["movies", "people"] = Query("movies", alias="type"),
):
    q = q.strip()
    if not q:
        return SearchResults(query=q, type=kind)

    if kind == "people":
        data = tmdb.get("/search/person", {"query": q, "include_adult": "false"}, ttl=300)
        people = [
            PersonCard(
                id=p["id"],
                name=p["name"],
                profile_url=tmdb.image(p.get("profile_path"), "w185"),
                known_for=p.get("known_for_department"),
            )
            for p in data["results"][:20]
        ]
        return SearchResults(query=q, type=kind, people=people, total=data.get("total_results", 0))

    data = tmdb.get("/search/movie", {"query": q, "include_adult": "false"}, ttl=300)
    movies = [to_card(m) for m in data["results"][:20]]
    return SearchResults(query=q, type=kind, movies=movies, total=data.get("total_results", 0))