from datetime import datetime

from pydantic import BaseModel

from .diary import DiaryOut


class ProfileStats(BaseModel):
    films: int
    average_rating: float | None
    this_year: int


class ProfileOut(BaseModel):
    username: str
    display_name: str | None
    avatar_url: str | None
    bio: str | None
    joined: datetime
    is_private: bool
    is_you: bool
    # For a private profile that is not yours, these are left empty.
    stats: ProfileStats | None
    recent: list[DiaryOut] | None
    followers: int | None = None
    following: int | None = None
    i_follow: bool = False


class FollowOut(BaseModel):
    followers: int
    i_follow: bool