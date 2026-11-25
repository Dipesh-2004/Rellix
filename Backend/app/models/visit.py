import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Index, Integer, String, UniqueConstraint, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from ..db import Base


class SiteVisit(Base):
    """One row for each browser for each day it visited the site."""

    __tablename__ = "site_visits"
    __table_args__ = (
        UniqueConstraint("day", "visitor_id", name="uq_site_visits_day_visitor"),
        Index("ix_site_visits_day", "day"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    day: Mapped[date] = mapped_column(Date, nullable=False)  # the date in Nepal time
    # A random id that lives in the visitor's own browser. It is not a name and not an IP address.
    visitor_id: Mapped[str] = mapped_column(String(64), nullable=False)
    # Set only when the visitor was signed in. If the account is deleted, this is cleared.
    user_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("users.id", ondelete="SET NULL"), index=True)
    pages: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default="1")
    first_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())