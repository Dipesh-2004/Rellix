import uuid
from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    Text,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from ..db import Base


class DiaryEntry(Base):
    """One film one member watched. The film's title, year and poster are saved here,
    so the Diary page loads fast without asking TMDB for every row."""

    __tablename__ = "diary_entries"
    __table_args__ = (
        CheckConstraint("rating is null or (rating >= 0.5 and rating <= 5)", name="ck_diary_rating"),
        CheckConstraint("review is null or length(review) <= 5000", name="ck_diary_review_len"),
        Index("ix_diary_user_watched", "user_id", "watched_on"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tmdb_id: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    year: Mapped[int | None] = mapped_column(Integer)
    poster_url: Mapped[str | None] = mapped_column(Text)
    rating: Mapped[float | None] = mapped_column(Float)
    review: Mapped[str | None] = mapped_column(Text)
    # A moderator can hide a review from everyone else. The writer still sees it in their diary.
    review_hidden: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default=text("false"))
    watched_on: Mapped[date] = mapped_column(Date, nullable=False, server_default=func.current_date())
    rewatch: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )