import uuid
from datetime import date, datetime, timedelta

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _check_rating(value: float | None) -> float | None:
    if value is None:
        return None
    if not 0.5 <= value <= 5 or (value * 2) != int(value * 2):
        raise ValueError("Rating must be from 0.5 to 5, in steps of 0.5.")
    return value


def _check_date(value: date | None) -> date | None:
    # One day of slack, because Nepal can already be on "tomorrow" while the server is not.
    if value is not None and value > date.today() + timedelta(days=1):
        raise ValueError("You can't log a film on a future date.")
    return value


def _check_poster(value: str | None) -> str | None:
    if value is not None and not value.startswith("https://image.tmdb.org/"):
        raise ValueError("Poster must come from TMDB.")
    return value


class DiaryCreate(BaseModel):
    tmdb_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=300)
    year: int | None = Field(default=None, ge=1870, le=2200)
    poster_url: str | None = Field(default=None, max_length=500)
    rating: float | None = None
    review: str | None = Field(default=None, max_length=5000)
    watched_on: date | None = None
    rewatch: bool = False

    _rating = field_validator("rating")(_check_rating)
    _date = field_validator("watched_on")(_check_date)
    _poster = field_validator("poster_url")(_check_poster)


class DiaryUpdate(BaseModel):
    """Only the fields you send are changed. Send "rating": null to remove a rating."""

    rating: float | None = None
    review: str | None = Field(default=None, max_length=5000)
    watched_on: date | None = None
    rewatch: bool | None = None

    _rating = field_validator("rating")(_check_rating)
    _date = field_validator("watched_on")(_check_date)


class DiaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    rating: float | None
    review: str | None
    watched_on: date
    rewatch: bool
    created_at: datetime