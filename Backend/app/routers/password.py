import secrets
from datetime import timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..mailer import send_email
from ..models import PasswordResetToken, RefreshToken, User
from ..ratelimit import forgot_limit, reset_limit
from ..schemas.auth import AuthOut
from ..schemas.password import ForgotIn, ResetIn
from ..security import as_utc, hash_password, hash_token, utcnow
from .auth import device_name, issue_tokens

router = APIRouter(prefix="/auth/password", tags=["auth"])

RESET_LINK_MINUTES = 30


def _reset_email(link: str) -> tuple[str, str, str]:
    """The subject, the HTML version and the plain-text version of the reset email."""
    subject = "Reset your Reelix password"
    text = (
        "Someone asked to reset the password for your Reelix account.\n\n"
        f"Open this link to choose a new password. It works once and expires in {RESET_LINK_MINUTES} minutes:\n"
        f"{link}\n\n"
        "If this wasn't you, you can ignore this email. Your password stays the same."
    )
    html = f"""\
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin:0 0 12px">Reset your password</h2>
  <p style="margin:0 0 20px;line-height:1.5">
    Someone asked to reset the password for your Reelix account. This link works once and expires in
    {RESET_LINK_MINUTES} minutes.
  </p>
  <p style="margin:0 0 24px">
    <a href="{link}" style="background:#D6F24A;color:#0B0A09;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold;display:inline-block">
      Choose a new password
    </a>
  </p>
  <p style="margin:0 0 8px;font-size:13px;color:#555;line-height:1.5">
    If the button doesn't work, copy this address into your browser:<br>{link}
  </p>
  <p style="margin:16px 0 0;font-size:13px;color:#555">
    If this wasn't you, ignore this email. Your password stays the same.
  </p>
</div>"""
    return subject, html, text


@router.post("/forgot", status_code=status.HTTP_202_ACCEPTED, dependencies=[Depends(forgot_limit)])
def forgot(body: ForgotIn, background: BackgroundTasks, db: Session = Depends(get_db)):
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
        subject, html, text = _reset_email(link)
        # Sent after the answer goes back, so the response takes the same time whether or not the email exists.
        # With no RESEND_API_KEY set, the message is printed in this terminal instead.
        background.add_task(send_email, user.email, subject, html, text)

    # The same answer whether or not the email exists, so this can't be used to find accounts.
    return {"message": "If an account exists for that email, a reset link is on its way."}


@router.post("/reset", response_model=AuthOut, dependencies=[Depends(reset_limit)])
def reset(body: ResetIn, request: Request, db: Session = Depends(get_db)):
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
    if user.email_verified_at is None:
        user.email_verified_at = now  # only the owner of the inbox could have opened this link

    # Anyone signed in with the old password, including a thief, is signed out everywhere.
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    return issue_tokens(db, user, device_name(request))  # signs the member in and saves everything