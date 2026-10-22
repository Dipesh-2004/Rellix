import uuid
from datetime import date, datetime

from pydantic import BaseModel


class FeedReview(BaseModel):
    id: uuid.UUID
    username: str
    display_name: str | None
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    rating: float | None
    review: str
    watched_on: date
    created_at: datetime
    likes: int
    liked: bool  # did the person looking at the page already like it?


class FeedMember(BaseModel):
    username: str
    display_name: str | None
    bio: str | None
    films: int  # how many films they have logged


class FeedOut(BaseModel):
    reviews: list[FeedReview]
    members: list[FeedMember]