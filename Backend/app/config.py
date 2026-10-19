from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Required: the app refuses to start if these are missing from .env
    database_url: str
    jwt_secret: str

    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 15
    refresh_token_days: int = 30
    frontend_origin: str = "http://localhost:5173"

    # Movie data. Optional so the rest of the app still starts without it.
    tmdb_read_token: str = ""

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, v: str) -> str:
        # Neon gives "postgresql://" or "postgres://". SQLAlchemy needs to be told
        # to use the psycopg driver we installed.
        for prefix in ("postgres://", "postgresql://"):
            if v.startswith(prefix):
                return "postgresql+psycopg://" + v[len(prefix):]
        return v

    @field_validator("jwt_secret")
    @classmethod
    def secret_is_long_enough(cls, v: str) -> str:
        if len(v) < 32:
            raise ValueError("JWT_SECRET must be at least 32 characters. Generate a longer one.")
        return v


@lru_cache
def get_settings() -> Settings:
    return Settings()