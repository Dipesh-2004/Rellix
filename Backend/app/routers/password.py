import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import PasswordResetToken, RefreshToken, User
from ..ratelimit import forgot_limit, reset_limit
from ..schemas.auth import AuthOut
from ..schemas.password import ForgotIn, ResetIn
from ..security import as_utc, hash_password, hash_token, utcnow
from .auth import issue_tokens

router = APIRouter(prefix="/auth/password", tags=["auth"])

RESET_LINK_MINUTES = 30


@router.post("/forgot", status_code=status.HTTP_202_ACCEPTED, dependencies=[Depends(forgot_limit)])
def forgot(body: ForgotIn, db: Session = Depends(get_db)):
    user = db.scalar(
        select(User).where(func.lower(User.email) == body.email.lower(), User.status == "active")
    )

    if user:
        now = utcnow()
        # Only the newest link should work: retire any earlier unused ones.
        db.execute(
            update(PasswordResetToken)
            .where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None))
            .values(used_at=now)
        )
        raw = secrets.token_urlsafe(32)
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=hash_token(raw),
                expires_at=now + timedelta(minutes=RESET_LINK_MINUTES),
            )
        )
        db.commit()

        link = f"{get_settings().frontend_origin}/reset-password?token={raw}"
        # No email service yet, so the link is printed here. Replace this with a real email later.
        print(f"\n[DEV] Password reset link for {user.email}:\n{link}\n", flush=True)

    # The same answer whether or not the email exists, so this can't be used to find accounts.
    return {"message": "If an account exists for that email, a reset link is on its way."}


@router.post("/reset", response_model=AuthOut, dependencies=[Depends(reset_limit)])
def reset(body: ResetIn, db: Session = Depends(get_db)):
    expired = HTTPException(status.HTTP_400_BAD_REQUEST, "This link has expired. Request a new one.")

    row = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == hash_token(body.token)))
    now = utcnow()
    if row is None or row.used_at is not None or as_utc(row.expires_at) <= now:
        raise expired

    user = db.get(User, row.user_id)
    if user is None or user.status != "active":
        raise expired

    user.password_hash = hash_password(body.password)
    row.used_at = now  # a link works only once

    # Anyone signed in with the old password, including a thief, is signed out everywhere.
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    return issue_tokens(db, user)  # signs the member in and saves everything