import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from .config import get_settings

_ph = PasswordHasher()
# Checked against when a login names an unknown account, so the response time does not
# reveal whether the account exists.
_DUMMY_HASH = _ph.hash("not-a-real-password")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def as_utc(dt: datetime) -> datetime:
    """Treat a datetime without a timezone as UTC."""
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    try:
        return _ph.verify(password_hash or _DUMMY_HASH, password) and password_hash is not None
    except (VerificationError, InvalidHashError):
        return False


def create_access_token(user_id: uuid.UUID, role: str) -> tuple[str, int]:
    """A short-lived signed token the browser sends with every request."""
    s = get_settings()
    now = utcnow()
    expires = now + timedelta(minutes=s.access_token_minutes)
    payload = {"sub": str(user_id), "role": role, "iat": now, "exp": expires, "typ": "access"}
    return jwt.encode(payload, s.jwt_secret, algorithm=s.jwt_algorithm), s.access_token_minutes * 60


def decode_access_token(token: str) -> dict:
    s = get_settings()
    payload = jwt.decode(token, s.jwt_secret, algorithms=[s.jwt_algorithm], options={"require": ["exp", "sub"]})
    if payload.get("typ") != "access":
        raise jwt.InvalidTokenError("wrong token type")
    return payload


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def new_refresh_token() -> tuple[str, str, datetime]:
    """Returns (token for the browser, hash for the database, expiry time)."""
    raw = secrets.token_urlsafe(48)
    expires = utcnow() + timedelta(days=get_settings().refresh_token_days)
    return raw, hash_token(raw), expires