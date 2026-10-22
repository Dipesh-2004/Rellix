import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from .diary import _check_poster


class ListCreate(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    is_public: bool = True


class ListUpdate(BaseModel):
    """Only the fields you send are changed."""

    title: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    is_public: bool | None = None


class ListItemAdd(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    year: int | None = Field(default=None, ge=1870, le=2200)
    poster_url: str | None = Field(default=None, max_length=500)

    _poster = field_validator("poster_url")(_check_poster)


class ListItemOut(BaseModel):
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    position: int


class ListSummary(BaseModel):
    id: uuid.UUID
    title: str
    description: str | None
    is_public: bool
    film_count: int
    covers: list[str]  # up to 4 posters, for the list's cover picture
    owner_username: str
    owner_display_name: str | None
    has_film: bool = False  # set when you ask "which of my lists already have film X?"
    created_at: datetime
    updated_at: datetime


class ListDetail(ListSummary):
    items: list[ListItemOut]
    is_owner: bool