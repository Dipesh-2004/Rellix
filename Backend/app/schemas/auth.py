import re
import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

USERNAME_RE = re.compile(r"^[A-Za-z0-9_]+$")


class EmailCodeIn(BaseModel):
    email: EmailStr


class EmailCodeVerifyIn(BaseModel):
    email: EmailStr
    code: str = Field(pattern=r"^\d{6}$")


class SignupIn(BaseModel):
    username: str = Field(min_length=3, max_length=20)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    # The 6-digit code that was emailed to this address.
    code: str = Field(pattern=r"^\d{6}$")

    @field_validator("username")
    @classmethod
    def username_chars(cls, v: str) -> str:
        if not USERNAME_RE.match(v):
            raise ValueError("Use letters, numbers and underscores only.")
        return v


class LoginIn(BaseModel):
    identifier: str = Field(min_length=1, max_length=254, description="Email address or username")
    password: str = Field(min_length=1, max_length=128)


class GoogleIn(BaseModel):
    credential: str = Field(min_length=1, max_length=4096, description="The token Google gave the website")


class RefreshIn(BaseModel):
    refresh_token: str = Field(min_length=1, max_length=200)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    username: str
    email: EmailStr
    role: str
    display_name: str | None = None
    avatar_url: str | None = None
    bio: str | None = None
    is_private: bool
    created_at: datetime


class AuthOut(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int = Field(description="Access token lifetime in seconds")
    user: UserOut