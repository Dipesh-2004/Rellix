import uuid
from datetime import date, datetime

from pydantic import BaseModel


class ReviewOut(BaseModel):
    id: uuid.UUID
    username: str
    display_name: str | None
    rating: float | None
    review: str
    watched_on: date
    rewatch: bool
    created_at: datetime
    likes: int
    liked: bool  # did the person looking at the page already like it?
    comments: int = 0  # how many replies this review has


class CommunityOut(BaseModel):
    count: int  # how many ratings Reelix members have given this film
    average: float | None
    distribution: list[int]  # 10 numbers: how many gave ½ star, 1 star, ... 5 stars
    reviews: list[ReviewOut]
    you_logged: bool
    your_rating: float | None