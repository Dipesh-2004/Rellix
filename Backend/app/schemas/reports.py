import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class ReportIn(BaseModel):
    reason: Literal["spam", "abusive", "spoiler", "other"]
    note: str | None = Field(default=None, max_length=300)


class ResolveIn(BaseModel):
    action: Literal["hide", "dismiss"]


class ReportOut(BaseModel):
    id: uuid.UUID
    reason: str
    note: str | None
    created_at: datetime
    reporter_username: str
    entry_id: uuid.UUID
    tmdb_id: int
    title: str
    author_username: str
    review: str | None
    review_hidden: bool