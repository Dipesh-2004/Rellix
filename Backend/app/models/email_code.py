import uuid
from datetime import datetime

from sqlalchemy import DateTime, Index, Integer, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from ..db import Base


class EmailCode(Base):
    """A 6-digit code emailed to someone who is signing up, to prove the email is really theirs."""

    __tablename__ = "email_codes"
    __table_args__ = (Index("ix_email_codes_email_created", "email", "created_at"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(Text, nullable=False)  # always lowercase
    code_hash: Mapped[str] = mapped_column(Text, nullable=False)  # the code itself is never stored
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())