from pydantic import BaseModel


class MovieCard(BaseModel):
    id: int
    title: str
    year: int | None = None
    release_date: str | None = None  # "2026-11-08", or empty when TMDB has no date yet
    poster_url: str | None = None
    stars: float | None = None  # 0 to 5 in half steps, ready for the StarRating component


class CastMember(BaseModel):
    id: int
    name: str
    character: str | None = None
    profile_url: str | None = None


class CrewMember(BaseModel):
    id: int
    name: str
    job: str  # "Director", "Writer, Producer", "Music", "Cinematography"...
    profile_url: str | None = None


class Provider(BaseModel):
    id: int
    name: str
    logo_url: str | None = None


class WatchOptions(BaseModel):
    link: str | None = None  # TMDB's page for this country, which credits JustWatch
    stream: list[Provider] = []  # included with a subscription
    rent: list[Provider] = []
    buy: list[Provider] = []


class MovieDetail(BaseModel):
    id: int
    title: str
    tagline: str | None = None
    overview: str | None = None
    year: int | None = None
    release_date: str | None = None
    released: bool = True  # false for a film that is not out yet
    runtime_min: int | None = None
    genres: list[str] = []
    countries: list[str] = []
    language: str | None = None
    age_rating: str | None = None  # "PG-13", "A", "UA"... whatever the official rating is
    imdb_id: str | None = None
    imdb_rating: float | None = None  # out of 10
    imdb_votes: str | None = None  # "2.3M"
    trailer_key: str | None = None  # the YouTube video id of the trailer
    poster_url: str | None = None
    backdrop_url: str | None = None
    stars: float | None = None
    director: str | None = None
    director_id: int | None = None
    director_photo_url: str | None = None
    crew: list[CrewMember] = []  # director, writers, producers, music, cinematography, editor
    cast: list[CastMember] = []
    watch: dict[str, WatchOptions] = {}  # where to watch, by country code ("IN", "US"...)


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