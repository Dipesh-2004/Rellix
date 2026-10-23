from concurrent.futures import ThreadPoolExecutor
from datetime import date

from fastapi import HTTPException

from . import tmdb

# TMDB's codes for Hindi, Telugu, Tamil, Malayalam and Kannada.
INDIAN_LANGUAGES = ["hi", "te", "ta", "ml", "kn"]


def fetch_many(jobs: list[tuple[str, dict, int]]) -> list[dict]:
    """Ask TMDB several questions at the same time, so the page doesn't wait for them one by one.

    Each job is (path, params, seconds to keep the answer). The answers come back in the same order.
    One failed question gives an empty answer. If every question fails, the first error is raised.
    """

    def run(job):
        path, params, ttl = job
        try:
            return tmdb.get(path, params, ttl=ttl), None
        except HTTPException as err:
            return {}, err

    with ThreadPoolExecutor(max_workers=8) as pool:
        outcomes = list(pool.map(run, jobs))

    if outcomes and all(err is not None for _, err in outcomes):
        raise outcomes[0][1]
    return [data for data, _ in outcomes]


def interleave(lists: list[list[dict]], limit: int, skip=()) -> list[dict]:
    """Take one film from each list in turn, so the result is a mix.

    Skips repeats, films without a poster, and films that are not released yet.
    """
    today = date.today().isoformat()
    seen = set(skip)
    out: list[dict] = []
    pos = [0] * len(lists)

    while len(out) < limit:
        progressed = False
        for k, films in enumerate(lists):
            while pos[k] < len(films):
                m = films[pos[k]]
                pos[k] += 1
                if m["id"] in seen or not m.get("poster_path"):
                    continue
                if (m.get("release_date") or "") > today:  # not out yet
                    continue
                seen.add(m["id"])
                out.append(m)
                progressed = True
                break
            if len(out) >= limit:
                break
        if not progressed:
            break
    return out