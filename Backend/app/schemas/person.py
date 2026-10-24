from pydantic import BaseModel


class PersonFilm(BaseModel):
    id: int
    title: str
    year: int | None = None
    release_date: str | None = None
    poster_url: str | None = None
    role: str | None = None  # the character for an actor, or the job for crew


class PersonDetail(BaseModel):
    id: int
    name: str
    biography: str | None = None
    birthday: str | None = None
    deathday: str | None = None
    place_of_birth: str | None = None
    department: str | None = None  # Acting, Directing, Writing...
    profile_url: str | None = None
    imdb_url: str | None = None
    tmdb_url: str
    known_for: list[PersonFilm] = []
    acting: list[PersonFilm] = []
    crew: list[PersonFilm] = []