import re
import secrets
import uuid
from datetime import datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..google_signin import verify_google_token
from ..mailer import send_email
from ..models import EmailCode, RefreshToken, User
from ..ratelimit import code_verify_limit, email_code_limit, google_limit, login_limit, signup_limit
from ..schemas.auth import (
    AuthOut,
    EmailCodeIn,
    EmailCodeVerifyIn,
    GoogleIn,
    LoginIn,
    RefreshIn,
    SignupIn,
    UserOut,
)
from ..security import (
    as_utc,
    create_access_token,
    hash_password,
    hash_token,
    new_refresh_token,
    utcnow,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

CODE_MINUTES = 10  # how long an emailed code works
CODE_MAX_TRIES = 5  # wrong guesses allowed per code
CODE_RESEND_SECONDS = 60  # the shortest wait between two codes for one email


def device_name(request: Request) -> str:
    """A short, readable name for the browser and system, like "Chrome on Windows"."""
    ua = request.headers.get("user-agent", "")
    if "Edg/" in ua:
        browser = "Edge"
    elif "OPR/" in ua or "Opera" in ua:
        browser = "Opera"
    elif "Firefox/" in ua:
        browser = "Firefox"
    elif "Chrome/" in ua or "CriOS/" in ua:
        browser = "Chrome"
    elif "Safari/" in ua:
        browser = "Safari"
    else:
        browser = "Browser"

    # Android phones also say "Linux", and iPhones also say "Mac OS X", so those are checked first.
    if "Android" in ua:
        system = "Android"
    elif "iPhone" in ua:
        system = "iPhone"
    elif "iPad" in ua:
        system = "iPad"
    elif "Windows" in ua:
        system = "Windows"
    elif "Mac OS X" in ua or "Macintosh" in ua:
        system = "Mac"
    elif "Linux" in ua:
        system = "Linux"
    else:
        system = None
    return f"{browser} on {system}" if system else browser


def issue_tokens(db: Session, user: User, device: str | None = None) -> AuthOut:
    """Create an access token and a refresh token for this user and save the refresh hash."""
    access, expires_in = create_access_token(user.id, user.role)
    raw, token_hash, expires_at = new_refresh_token()
    db.add(RefreshToken(user_id=user.id, token_hash=token_hash, expires_at=expires_at, device=device))
    db.commit()
    return AuthOut(
        access_token=access,
        refresh_token=raw,
        expires_in=expires_in,
        user=UserOut.model_validate(user),
    )


# ---- Email codes (proving an email is real before an account is made) ------------------------


def _code_email(code: str) -> tuple[str, str, str]:
    """The subject, the HTML version and the plain-text version of the code email."""
    subject = f"{code} is your Reelix code"
    text = (
        f"Your Reelix confirmation code is: {code}\n\n"
        f"It works for {CODE_MINUTES} minutes. Type it into the sign-up page to confirm this email.\n\n"
        "If you didn't ask for this, you can ignore this email."
    )
    html = f"""\
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin:0 0 12px">Confirm your email</h2>
  <p style="margin:0 0 20px;line-height:1.5">
    Type this code into the Reelix sign-up page. It works for {CODE_MINUTES} minutes.
  </p>
  <p style="margin:0 0 24px;font-size:34px;font-weight:bold;letter-spacing:8px;background:#f3f3f3;padding:16px;text-align:center;border-radius:12px">
    {code}
  </p>
  <p style="margin:0;font-size:13px;color:#555">
    If you didn't ask for this, ignore this email.
  </p>
</div>"""
    return subject, html, text


def _check_code(db: Session, email: str, code: str) -> EmailCode:
    """Return the matching code row, or raise. A wrong guess is counted against the code."""
    row = db.scalar(
        select(EmailCode)
        .where(EmailCode.email == email, EmailCode.used_at.is_(None))
        .order_by(EmailCode.created_at.desc())
        .limit(1)
    )
    if row is None or as_utc(row.expires_at) <= utcnow():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That code has expired. Request a new one.")
    if row.attempts >= CODE_MAX_TRIES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Too many wrong tries. Request a new code.")

    if not secrets.compare_digest(row.code_hash, hash_token(f"{email}:{code}")):
        row.attempts += 1
        db.commit()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "That code isn't right. Check it and try again.")
    return row


@router.post(
    "/email-code",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(email_code_limit)],
)
def send_email_code(body: EmailCodeIn, background: BackgroundTasks, db: Session = Depends(get_db)):
    email = body.email.lower()

    if db.scalar(select(User.id).where(func.lower(User.email) == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists.")

    now = utcnow()
    latest = db.scalar(
        select(EmailCode).where(EmailCode.email == email).order_by(EmailCode.created_at.desc()).limit(1)
    )
    if latest is not None and (now - as_utc(latest.created_at)).total_seconds() < CODE_RESEND_SECONDS:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Please wait a minute before asking for another code.")

    # Tidy up: forget codes that are more than a day old, and retire any unused code for this email.
    db.execute(delete(EmailCode).where(EmailCode.expires_at < now - timedelta(days=1)))
    db.execute(
        update(EmailCode).where(EmailCode.email == email, EmailCode.used_at.is_(None)).values(used_at=now)
    )

    code = f"{secrets.randbelow(1_000_000):06d}"
    db.add(
        EmailCode(
            email=email,
            code_hash=hash_token(f"{email}:{code}"),
            expires_at=now + timedelta(minutes=CODE_MINUTES),
        )
    )
    db.commit()

    subject, html, text = _code_email(code)
    background.add_task(send_email, email, subject, html, text)
    return {"message": "We sent a 6-digit code to your email.", "expires_in": CODE_MINUTES * 60}


@router.post("/email-code/verify", dependencies=[Depends(code_verify_limit)])
def verify_email_code(body: EmailCodeVerifyIn, db: Session = Depends(get_db)):
    # Only checks the code, so the page can move on to the next step. The code is used up at sign-up.
    _check_code(db, body.email.lower(), body.code)
    return {"ok": True}


@router.post(
    "/signup",
    response_model=AuthOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(signup_limit)],
)
def signup(body: SignupIn, request: Request, db: Session = Depends(get_db)):
    email = body.email.lower()

    if db.scalar(select(User.id).where(func.lower(User.email) == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists.")
    if db.scalar(select(User.id).where(func.lower(User.username) == body.username.lower())):
        raise HTTPException(status.HTTP_409_CONFLICT, "That username is taken.")

    # The emailed code proves this email belongs to the person signing up.
    code_row = _check_code(db, email, body.code)
    now = utcnow()
    code_row.used_at = now  # a code works once

    user = User(
        username=body.username,
        email=email,
        password_hash=hash_password(body.password),
        email_verified_at=now,
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        # Two sign-ups racing for the same name: the database's unique rules catch it.
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "That username or email is already in use.")

    db.refresh(user)
    return issue_tokens(db, user, device_name(request))


@router.post("/login", response_model=AuthOut, dependencies=[Depends(login_limit)])
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    ident = body.identifier.strip().lower()
    user = db.scalar(
        select(User).where(or_(func.lower(User.email) == ident, func.lower(User.username) == ident))
    )
    ok = verify_password(body.password, user.password_hash if user else None)

    # One message for "no such account" and "wrong password", so it can't be used to find accounts.
    if not user or not ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Email, username or password is incorrect.")
    if user.status == "suspended":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This account is suspended.")
    if user.status != "active":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Email, username or password is incorrect.")

    user.last_login_at = utcnow()
    return issue_tokens(db, user, device_name(request))


def make_username(db: Session, email: str) -> str:
    """Make a free username from the first part of the email address."""
    base = re.sub(r"[^A-Za-z0-9_]", "", email.split("@")[0])[:14]
    if len(base) < 3:
        base = (base + "member")[:14]
    candidate = base
    while db.scalar(select(User.id).where(func.lower(User.username) == candidate.lower())):
        candidate = f"{base}{secrets.randbelow(10000):04d}"  # at most 18 characters
    return candidate


@router.post("/google", response_model=AuthOut, dependencies=[Depends(google_limit)])
def google_sign_in(body: GoogleIn, request: Request, db: Session = Depends(get_db)):
    claims = verify_google_token(body.credential)
    sub = claims["sub"]
    email = claims["email"].lower()
    now = utcnow()

    user = db.scalar(select(User).where(User.google_sub == sub))

    if user is None:
        user = db.scalar(select(User).where(func.lower(User.email) == email))
        if user is not None:
            # Someone already has an account with this email, so connect Google to it.
            if user.google_sub is not None and user.google_sub != sub:
                raise HTTPException(status.HTTP_409_CONFLICT, "That email is linked to a different Google account.")
            if user.email_verified_at is None:
                # Nobody has ever proved this email belongs to the person who made the account.
                # Google just proved it. To be safe, the old password is switched off and old
                # sign-ins are ended. The real owner can set a new password with "Forgot password".
                user.password_hash = hash_password(secrets.token_urlsafe(32))
                db.execute(
                    update(RefreshToken)
                    .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
                    .values(revoked_at=now)
                )
                user.email_verified_at = now
            user.google_sub = sub
        else:
            # A new member. They have no password, but "Forgot password" can give them one later.
            name = (claims.get("name") or "").strip()[:50] or None
            user = User(
                username=make_username(db, email),
                email=email,
                password_hash=hash_password(secrets.token_urlsafe(32)),
                google_sub=sub,
                display_name=name,
                avatar_url=claims.get("picture"),
                email_verified_at=now,
            )
            db.add(user)
            try:
                db.flush()
            except IntegrityError:
                db.rollback()
                raise HTTPException(status.HTTP_409_CONFLICT, "That email is already in use.")
            db.refresh(user)

    if user.status == "suspended":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This account is suspended.")
    if user.status != "active":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "We couldn't sign you in.")

    user.last_login_at = now
    return issue_tokens(db, user, device_name(request))


@router.post("/refresh", response_model=AuthOut)
def refresh(body: RefreshIn, db: Session = Depends(get_db)):
    invalid = HTTPException(status.HTTP_401_UNAUTHORIZED, "Your session has expired. Sign in again.")
    row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(body.refresh_token)))
    if row is None:
        raise invalid

    now = utcnow()
    if row.revoked_at is not None:
        # A token that was already used is being used again. Either the browser has a bug or the
        # token was stolen. Revoke every session for this member so a thief's copy stops working too.
        db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == row.user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        db.commit()
        raise invalid
    if as_utc(row.expires_at) <= now:
        raise invalid

    user = db.get(User, row.user_id)
    if user is None or user.status != "active":
        raise invalid

    row.revoked_at = now  # each refresh token works only once
    return issue_tokens(db, user, row.device)  # the new token keeps the same device name


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(body: RefreshIn, db: Session = Depends(get_db)):
    row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(body.refresh_token)))
    if row is not None and row.revoked_at is None:
        row.revoked_at = utcnow()
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---- Where you're signed in ------------------------------------------------------------------
# Every refresh token that is not revoked or expired is one signed-in device, because each refresh
# replaces the old token with a new one.


class SessionOut(BaseModel):
    id: uuid.UUID
    device: str
    last_active: datetime
    current: bool


class SessionsIn(BaseModel):
    # The browser's own refresh token, so the server can tell which entry is "this device".
    refresh_token: str | None = Field(default=None, max_length=500)


@router.post("/sessions", response_model=list[SessionOut])
def list_sessions(
    body: SessionsIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_hash = hash_token(body.refresh_token) if body.refresh_token else None
    rows = db.scalars(
        select(RefreshToken)
        .where(
            RefreshToken.user_id == user.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > utcnow(),
        )
        .order_by(RefreshToken.created_at.desc())
    ).all()
    return [
        SessionOut(
            id=r.id,
            device=r.device or "Unknown device",
            last_active=r.created_at,
            current=current_hash is not None and r.token_hash == current_hash,
        )
        for r in rows
    ]


@router.post("/sessions/revoke-others")
def revoke_other_sessions(
    body: SessionsIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.refresh_token:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "We can't tell which device is this one. Sign in again.")
    current_hash = hash_token(body.refresh_token)
    result = db.execute(
        update(RefreshToken)
        .where(
            RefreshToken.user_id == user.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.token_hash != current_hash,
        )
        .values(revoked_at=utcnow())
    )
    db.commit()
    return {"revoked": result.rowcount or 0}


@router.post("/sessions/{session_id}/revoke")
def revoke_session(
    session_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Only your own sign-ins can be ended. Another member's id just does nothing.
    db.execute(
        update(RefreshToken)
        .where(
            RefreshToken.id == session_id,
            RefreshToken.user_id == user.id,
            RefreshToken.revoked_at.is_(None),
        )
        .values(revoked_at=utcnow())
    )
    db.commit()
    return {"ok": True}


# ---- Delete account --------------------------------------------------------------------------


class DeleteAccountIn(BaseModel):
    confirm: str = Field(max_length=100)


@router.post("/delete-account")
def delete_account(
    body: DeleteAccountIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete the signed-in member's own account. They confirm by typing their username."""
    if body.confirm.strip().lower() != user.username.lower():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Type your username exactly to confirm.")

    # Never delete the last active admin, or nobody could run the site.
    if user.role == "admin":
        other_admins = (
            db.scalar(
                select(func.count())
                .select_from(User)
                .where(User.role == "admin", User.status == "active", User.id != user.id)
            )
            or 0
        )
        if other_admins == 0:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "You are the only admin. Make someone else an admin before deleting this account.",
            )

    user_id = user.id
    try:
        # The database removes the diary, lists, follows, likes and notifications along with the member.
        db.delete(user)
        db.commit()
    except IntegrityError:
        # Something still points at this member and blocks a full delete. Anonymise instead:
        # wipe everything personal, free the username and email, and end every sign-in.
        db.rollback()
        user = db.get(User, user_id)
        user.status = "deleted"
        user.username = f"deleted_{secrets.token_hex(4)}"
        user.email = f"deleted-{user_id}@deleted.invalid"
        user.password_hash = hash_password(secrets.token_urlsafe(32))
        user.google_sub = None
        user.display_name = None
        user.avatar_url = None
        user.bio = None
        user.is_private = True
        db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=utcnow())
        )
        db.commit()

    return {"ok": True}