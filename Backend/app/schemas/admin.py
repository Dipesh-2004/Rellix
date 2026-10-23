import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


class OverviewOut(BaseModel):
    members: int
    new_today: int
    new_week: int
    suspended: int
    films: int
    reviews: int
    open_reports: int


class MemberRow(BaseModel):
    id: uuid.UUID
    username: str
    email: str
    display_name: str | None
    role: str
    status: str
    is_private: bool
    via_google: bool
    joined: datetime
    last_login_at: datetime | None
    films: int
    reviews: int


class AdminEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    rating: float | None
    review: str | None
    review_hidden: bool
    watched_on: date


class MemberDetail(MemberRow):
    bio: str | None
    # Left empty for a private profile, so admins can't read a private diary.
    entries: list[AdminEntry] | None


class MembersOut(BaseModel):
    items: list[MemberRow]
    total: int
    page_size: int


class StatusIn(BaseModel):
    status: Literal["active", "suspended"]


class RoleIn(BaseModel):
    role: Literal["member", "moderator", "admin"]


class HiddenIn(BaseModel):
    hidden: bool