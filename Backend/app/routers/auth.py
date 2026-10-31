import re
import secrets

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..google_signin import verify_google_token
from ..models import RefreshToken, User
from ..ratelimit import google_limit, login_limit, signup_limit
from ..schemas.auth import AuthOut, GoogleIn, LoginIn, RefreshIn, SignupIn, UserOut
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


def issue_tokens(db: Session, user: User) -> AuthOut:
    """Create an access token and a refresh token for this user and save the refresh hash."""
    access, expires_in = create_access_token(user.id, user.role)
    raw, token_hash, expires_at = new_refresh_token()
    db.add(RefreshToken(user_id=user.id, token_hash=token_hash, expires_at=expires_at))
    db.commit()
    return AuthOut(
        access_token=access,
        refresh_token=raw,
        expires_in=expires_in,
        user=UserOut.model_validate(user),
    )


@router.post(
    "/signup",
    response_model=AuthOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(signup_limit)],
)
def signup(body: SignupIn, db: Session = Depends(get_db)):
    email = body.email.lower()

    if db.scalar(select(User.id).where(func.lower(User.email) == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists.")
    if db.scalar(select(User.id).where(func.lower(User.username) == body.username.lower())):
        raise HTTPException(status.HTTP_409_CONFLICT, "That username is taken.")

    user = User(username=body.username, email=email, password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        # Two sign-ups racing for the same name: the database's unique rules catch it.
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "That username or email is already in use.")

    db.refresh(user)
    return issue_tokens(db, user)


@router.post("/login", response_model=AuthOut, dependencies=[Depends(login_limit)])
def login(body: LoginIn, db: Session = Depends(get_db)):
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
    return issue_tokens(db, user)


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
def google_sign_in(body: GoogleIn, db: Session = Depends(get_db)):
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
    return issue_tokens(db, user)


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
    return issue_tokens(db, user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(body: RefreshIn, db: Session = Depends(get_db)):
    row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(body.refresh_token)))
    if row is not None and row.revoked_at is None:
        row.revoked_at = utcnow()
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


class DeleteAccountIn(BaseModel):
    confirm: str = Field(max_length=100)


@router.post("/delete-account", status_code=status.HTTP_204_NO_CONTENT)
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

    return Response(status_code=status.HTTP_204_NO_CONTENT)