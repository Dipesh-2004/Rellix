import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, Index, String, Text, Uuid, func, text
from sqlalchemy.orm import Mapped, mapped_column

from ..db import Base

ROLES = ("member", "moderator", "admin")
STATUSES = ("active", "suspended", "deleted")


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role in ('member', 'moderator', 'admin')", name="ck_users_role"),
        CheckConstraint("status in ('active', 'suspended', 'deleted')", name="ck_users_status"),
        CheckConstraint("length(username) between 3 and 20", name="ck_users_username_len"),
        CheckConstraint("bio is null or length(bio) <= 300", name="ck_users_bio_len"),
        # Usernames and emails are unique ignoring case: "Dipesh" and "dipesh" are the same person.
        Index("uq_users_username_lower", text("lower(username)"), unique=True),
        Index("uq_users_email_lower", text("lower(email)"), unique=True),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    username: Mapped[str] = mapped_column(String(20), nullable=False)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    # Google's own id for this person, saved the first time they use "Continue with Google".
    google_sub: Mapped[str | None] = mapped_column(String(255), unique=True)
    role: Mapped[str] = mapped_column(Text, nullable=False, default="member", server_default="member")
    status: Mapped[str] = mapped_column(Text, nullable=False, default="active", server_default="active")
    display_name: Mapped[str | None] = mapped_column(Text)
    avatar_url: Mapped[str | None] = mapped_column(Text)
    bio: Mapped[str | None] = mapped_column(Text)
    is_private: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default=text("false"))
    email_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )