import time

import httpx
from fastapi import HTTPException

from .config import get_settings

BASE = "https://api.themoviedb.org/3"
IMAGE_BASE = "https://image.tmdb.org/t/p"

# A small memory cache, so a popular page doesn't ask TMDB the same question over and over.
_cache: dict[str, tuple[float, dict]] = {}


def image(path: str | None, size: str = "w500") -> str | None:
    """Turn a TMDB image path like /abc.jpg into a full web address."""
    return f"{IMAGE_BASE}/{size}{path}" if path else None


def get(path: str, params: dict | None = None, ttl: int = 600) -> dict:
    token = get_settings().tmdb_read_token
    if not token:
        raise HTTPException(503, "Movie data is not set up yet. Add TMDB_READ_TOKEN to .env.")

    key = f"{path}?{sorted((params or {}).items())}"
    hit = _cache.get(key)
    if hit and hit[0] > time.time():
        return hit[1]

    try:
        res = httpx.get(
            f"{BASE}{path}",
            params=params,
            headers={"Authorization": f"Bearer {token}", "accept": "application/json"},
            timeout=10,
        )
    except httpx.HTTPError:
        raise HTTPException(502, "Could not reach the movie database. Try again.")

    if res.status_code == 404:
        raise HTTPException(404, "Not found.")
    if res.status_code >= 400:
        raise HTTPException(502, "The movie database returned an error.")

    data = res.json()
    _cache[key] = (time.time() + ttl, data)
    return data