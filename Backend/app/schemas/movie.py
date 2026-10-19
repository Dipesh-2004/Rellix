from pydantic import BaseModel


class MovieCard(BaseModel):
    id: int
    title: str
    year: int | None = None
    poster_url: str | None = None
    stars: float | None = None  # 0 to 5 in half steps, ready for the StarRating component


class CastMember(BaseModel):
    id: int
    name: str
    character: str | None = None
    profile_url: str | None = None


class MovieDetail(BaseModel):
    id: int
    title: str
    tagline: str | None = None
    overview: str | None = None
    year: int | None = None
    runtime_min: int | None = None
    genres: list[str] = []
    poster_url: str | None = None
    backdrop_url: str | None = None
    stars: float | None = None
    director: str | None = None
    cast: list[CastMember] = []


class PersonCard(BaseModel):
    id: int
    name: str
    profile_url: str | None = None
    known_for: str | None = None


class SearchResults(BaseModel):
    query: str
    type: str
    movies: list[MovieCard] = []
    people: list[PersonCard] = []
    total: int = 0