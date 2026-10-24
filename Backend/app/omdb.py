import json
import time
import urllib.parse
import urllib.request

from .config import get_settings

# Answers are kept for 6 hours, so each film asks OMDb only a few times a day.
_TTL = 6 * 3600
_cache: dict[str, tuple[float, dict | None]] = {}


def _short_votes(text: str | None) -> str | None:
    """'2,300,000' becomes '2.3M'."""
    try:
        n = int((text or "").replace(",", ""))
    except ValueError:
        return None
    if n >= 1_000_000:
        return f"{n / 1_000_000:.1f}M".replace(".0M", "M")
    if n >= 1_000:
        return f"{n / 1_000:.1f}K".replace(".0K", "K")
    return str(n)


def imdb_info(imdb_id: str | None) -> dict | None:
    """The IMDb rating and vote count for a film, or None if we can't get one."""
    key = get_settings().omdb_api_key
    if not key or not imdb_id:
        return None

    hit = _cache.get(imdb_id)
    if hit and hit[0] > time.time():
        return hit[1]

    result = None
    try:
        url = "https://www.omdbapi.com/?" + urllib.parse.urlencode({"apikey": key, "i": imdb_id})
        with urllib.request.urlopen(url, timeout=5) as response:
            data = json.load(response)
        rating = data.get("imdbRating")
        if data.get("Response") == "True" and rating not in (None, "N/A"):
            result = {"rating": float(rating), "votes": _short_votes(data.get("imdbVotes"))}
    except Exception:
        return None  # OMDb was slow or down. Try again next time, don't remember the failure.

    _cache[imdb_id] = (time.time() + _TTL, result)
    return result