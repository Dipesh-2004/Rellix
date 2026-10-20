from pydantic import BaseModel

from .movie import MovieCard


class Genre(BaseModel):
    id: int
    name: str


class BrowsePage(BaseModel):
    page: int
    total_pages: int
    movies: list[MovieCard]