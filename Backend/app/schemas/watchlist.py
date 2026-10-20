from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .diary import _check_poster


class WatchlistAdd(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    year: int | None = Field(default=None, ge=1870, le=2200)
    poster_url: str | None = Field(default=None, max_length=500)

    _poster = field_validator("poster_url")(_check_poster)


class WatchlistOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    created_at: datetime