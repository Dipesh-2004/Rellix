import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Text, UniqueConstraint, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from ..db import Base


class Report(Base):
    """A member telling us a review breaks the rules. One report per member per review."""

    __tablename__ = "reports"
    __table_args__ = (
        CheckConstraint("reason in ('spam', 'abusive', 'spoiler', 'other')", name="ck_reports_reason"),
        CheckConstraint("status in ('open', 'resolved', 'dismissed')", name="ck_reports_status"),
        CheckConstraint("note is null or length(note) <= 300", name="ck_reports_note_len"),
        UniqueConstraint("entry_id", "reporter_id", name="uq_reports_entry_reporter"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    entry_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("diary_entries.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reporter_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    note: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="open", server_default="open")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())