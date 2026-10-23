from datetime import date

from pydantic import BaseModel, ConfigDict


class InterestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    release_date: date | None  # empty when TMDB has not announced a date yet