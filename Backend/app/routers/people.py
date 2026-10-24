from fastapi import APIRouter, Path

from .. import tmdb
from ..schemas.person import PersonDetail, PersonFilm

router = APIRouter(prefix="/people", tags=["people"])

# The behind-the-camera jobs we list on a person's page.
CREW_JOBS = {
    "Director",
    "Writer",
    "Screenplay",
    "Story",
    "Producer",
    "Executive Producer",
    "Original Music Composer",
    "Composer",
    "Director of Photography",
    "Editor",
}


def _film(m: dict, role: str | None) -> PersonFilm:
    date_text = m.get("release_date") or None
    year = int(date_text[:4]) if date_text and date_text[:4].isdigit() else None
    return PersonFilm(
        id=m["id"],
        title=m.get("title") or "Untitled",
        year=year,
        release_date=date_text,
        poster_url=tmdb.image(m.get("poster_path")),
        role=role or None,
    )


def _newest_first(films: list[PersonFilm]) -> list[PersonFilm]:
    # Films with no date yet (coming later) go to the top.
    return sorted(films, key=lambda f: f.release_date or "9999-12-31", reverse=True)


@router.get("/{person_id}", response_model=PersonDetail)
def person(person_id: int = Path(gt=0)):
    p = tmdb.get(f"/person/{person_id}", {"append_to_response": "movie_credits"}, ttl=3600)
    credits = p.get("movie_credits") or {}
    department = p.get("known_for_department") or None

    cast = [c for c in credits.get("cast", []) if c.get("title")]
    crew = [c for c in credits.get("crew", []) if c.get("title")]

    # "Known for": the most popular films in the person's main job.
    pool = cast if department == "Acting" else [c for c in crew if c.get("department") == department]
    if not pool:
        pool = cast or crew
    known, seen = [], set()
    for c in sorted(pool, key=lambda c: c.get("popularity") or 0, reverse=True):
        if c["id"] in seen or not c.get("poster_path"):
            continue
        seen.add(c["id"])
        known.append(_film(c, c.get("character") or c.get("job")))
        if len(known) == 10:
            break

    # Acting credits, each film once.
    acting, seen = [], set()
    for c in cast:
        if c["id"] not in seen:
            seen.add(c["id"])
            acting.append(_film(c, c.get("character")))

    # Crew credits: one row per film, with all of the person's jobs on it.
    jobs: dict[int, tuple[dict, list[str]]] = {}
    for c in crew:
        if c.get("job") in CREW_JOBS:
            jobs.setdefault(c["id"], (c, []))[1].append(c["job"])
    crew_films = [_film(c, ", ".join(dict.fromkeys(j))) for c, j in jobs.values()]

    imdb_id = p.get("imdb_id")
    return PersonDetail(
        id=p["id"],
        name=p.get("name") or "Unknown",
        biography=(p.get("biography") or "").strip() or None,
        birthday=p.get("birthday") or None,
        deathday=p.get("deathday") or None,
        place_of_birth=p.get("place_of_birth") or None,
        department=department,
        # "h632" is TMDB's large size for people photos.
        profile_url=tmdb.image(p.get("profile_path"), "h632"),
        imdb_url=f"https://www.imdb.com/name/{imdb_id}/" if imdb_id else None,
        tmdb_url=f"https://www.themoviedb.org/person/{p['id']}",
        known_for=known,
        acting=_newest_first(acting)[:200],
        crew=_newest_first(crew_films)[:100],
    )