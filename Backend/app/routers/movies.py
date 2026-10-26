from datetime import date, timedelta
from typing import Literal

from fastapi import APIRouter, Query

from .. import omdb, tmdb
from ..mixer import fetch_many, interleave
from ..schemas.browse import BrowsePage, Genre
from ..schemas.movie import CastMember, CrewMember, MovieCard, MovieDetail, Provider, WatchOptions

router = APIRouter(prefix="/movies", tags=["movies"])

# "Trending now" only shows films released in the last RECENT_DAYS days,
# or coming out in the next UPCOMING_DAYS days. Make these numbers bigger or smaller if you like.
RECENT_DAYS = 120
UPCOMING_DAYS = 0

# When "All languages" is chosen, these languages are mixed together on every page.
# en English, hi Hindi, ko Korean, ja Japanese, te Telugu, ta Tamil, ml Malayalam,
# kn Kannada, ne Nepali, es Spanish, fr French, zh Chinese.
MIX_LANGUAGES = ["en", "hi", "ko", "ja", "te", "ta", "ml", "kn", "ne", "es", "fr", "zh"]
PER_LANGUAGE = 4  # films taken from each language for one page
TMDB_PAGE_SIZE = 20  # TMDB always gives 20 films per page
STEPS_PER_TMDB_PAGE = TMDB_PAGE_SIZE // PER_LANGUAGE  # so one TMDB page feeds 5 of our pages

# Trailers are asked for in these languages, so Indian films get their own-language trailers too.
VIDEO_LANGUAGES = "en,null,hi,te,ta,ml,kn,ko,ja,ne,bn,mr,pa"

# TMDB's long country names, made short.
SHORT_COUNTRY = {
    "United States of America": "USA",
    "United Kingdom": "UK",
}

# The countries we show "where to watch" for.
WATCH_REGIONS = ("IN", "NP", "US", "GB", "CA", "AU", "DE", "FR", "ES", "JP", "KR", "BR")

# The crew jobs we show, what we call them, and the order they appear in.
# TMDB's own job names are on the left.
CREW_JOBS = {
    "Director": "Director",
    "Screenplay": "Writer",
    "Writer": "Writer",
    "Story": "Story",
    "Novel": "Novel",
    "Producer": "Producer",
    "Original Music Composer": "Music",
    "Director of Photography": "Cinematography",
    "Editor": "Editor",
}
CREW_ORDER = ["Director", "Writer", "Story", "Novel", "Producer", "Music", "Cinematography", "Editor"]
# Most people to show for each role, so a long list of producers does not fill the row.
CREW_LIMIT = {"Director": 2, "Writer": 2, "Story": 1, "Novel": 1, "Producer": 2, "Music": 1, "Cinematography": 1, "Editor": 1}


def _year(date_text: str | None) -> int | None:
    date_text = date_text or ""
    return int(date_text[:4]) if date_text[:4].isdigit() else None


def _stars(vote: float | None) -> float | None:
    # TMDB rates out of 10. We show 5 stars in half steps, so 7.8 becomes 4.0 stars.
    return round(vote) / 2 if vote else None


def _age_rating(m: dict) -> str | None:
    """The official age rating. India first, then the US, then the UK, then anything else."""
    by_country: dict[str, str] = {}
    for entry in (m.get("release_dates") or {}).get("results", []):
        for d in entry.get("release_dates", []):
            cert = (d.get("certification") or "").strip()
            if cert:
                by_country.setdefault(entry.get("iso_3166_1"), cert)
    for country in ("IN", "US", "GB"):
        if country in by_country:
            return by_country[country]
    return next(iter(by_country.values()), None)


def _language(m: dict) -> str | None:
    spoken = m.get("spoken_languages") or []
    original = m.get("original_language")
    for lang in spoken:
        if lang.get("iso_639_1") == original and lang.get("english_name"):
            return lang["english_name"]
    return spoken[0].get("english_name") if spoken else None


def _trailer_key(m: dict) -> str | None:
    """The YouTube id of the best trailer: real trailers first, official ones, then the film's own language, then newest."""
    videos = [
        v
        for v in (m.get("videos") or {}).get("results", [])
        if v.get("site") == "YouTube" and v.get("key") and v.get("type") in ("Trailer", "Teaser")
    ]
    if not videos:
        return None
    original = m.get("original_language")
    best = max(
        videos,
        key=lambda v: (
            v.get("type") == "Trailer",
            bool(v.get("official")),
            v.get("iso_639_1") == original,
            v.get("published_at") or "",
        ),
    )
    return best["key"]


def _crew(credits: dict) -> list[CrewMember]:
    """The key people behind the film: director, writers, producers, music, cinematography, editor.
    Someone with two jobs appears once, with both roles."""
    taken: dict[str, int] = {}  # how many people we already took for each role
    people: dict[int, dict] = {}  # person id -> their details and roles

    for c in credits.get("crew", []):
        role = CREW_JOBS.get(c.get("job"))
        if not role or not c.get("id") or not c.get("name"):
            continue
        person = people.get(c["id"])
        if person and role in person["roles"]:
            continue
        # Skip the role if we already have enough people for it (unless this person is already listed for another role).
        if not person and taken.get(role, 0) >= CREW_LIMIT[role]:
            continue
        if person is None:
            person = people[c["id"]] = {"c": c, "roles": set()}
        if role not in person["roles"]:
            person["roles"].add(role)
            taken[role] = taken.get(role, 0) + 1

    def rank(role: str) -> int:
        return CREW_ORDER.index(role)

    ordered = sorted(people.values(), key=lambda p: min(rank(r) for r in p["roles"]))
    return [
        CrewMember(
            id=p["c"]["id"],
            name=p["c"]["name"],
            job=", ".join(sorted(p["roles"], key=rank)),
            profile_url=tmdb.image(p["c"].get("profile_path"), "h632"),
        )
        for p in ordered
    ][:10]


def _watch(m: dict) -> dict[str, WatchOptions]:
    """Where the film can be watched, for each country in WATCH_REGIONS. Countries with nothing are left out."""
    results = (m.get("watch/providers") or {}).get("results") or {}

    def providers(items: list[dict] | None) -> list[Provider]:
        return [
            Provider(id=p["provider_id"], name=p["provider_name"], logo_url=tmdb.image(p.get("logo_path"), "w92"))
            for p in (items or [])
            if p.get("provider_id") and p.get("provider_name")
        ]

    out: dict[str, WatchOptions] = {}
    for region in WATCH_REGIONS:
        r = results.get(region)
        if not r:
            continue
        options = WatchOptions(
            link=r.get("link"),
            stream=providers(r.get("flatrate")),
            rent=providers(r.get("rent")),
            buy=providers(r.get("buy")),
        )
        if options.stream or options.rent or options.buy:
            out[region] = options
    return out


def to_card(m: dict) -> MovieCard:
    """Turn one TMDB movie into the small shape our cards need."""
    return MovieCard(
        id=m["id"],
        title=m.get("title") or "Untitled",
        year=_year(m.get("release_date")),
        release_date=m.get("release_date") or None,
        poster_url=tmdb.image(m.get("poster_path")),
        stars=_stars(m.get("vote_average")),
    )


def _mix(lists: list[list[dict]]) -> list[dict]:
    """Take one film from each list in turn, so no single language fills the page. Skips repeats and films with no poster."""
    seen: set[int] = set()
    out: list[dict] = []
    for i in range(max((len(items) for items in lists), default=0)):
        for items in lists:
            if i < len(items):
                m = items[i]
                if m["id"] in seen or not m.get("poster_path"):
                    continue
                seen.add(m["id"])
                out.append(m)
    return out


def _discover_params(sort: str, language: str | None, genre: int | None, tmdb_page: int) -> dict:
    today = date.today()
    params: dict = {"page": tmdb_page, "include_adult": "false"}
    if genre:
        params["with_genres"] = genre
    if language:
        params["with_original_language"] = language

    # Films in smaller languages get far fewer votes than Hollywood ones, so ask for fewer votes there.
    # Nepali has the smallest number of all.
    if language == "ne":
        top_votes, new_votes = 3, 1
    elif language and language != "en":
        top_votes, new_votes = 50, 3
    else:
        top_votes, new_votes = 500, 20

    if sort == "upcoming":
        # Films that are not out yet, most talked-about first.
        params["sort_by"] = "popularity.desc"
        params["primary_release_date.gte"] = (today + timedelta(days=1)).isoformat()
    elif sort == "popular":
        params["sort_by"] = "popularity.desc"
        params["primary_release_date.lte"] = today.isoformat()
    elif sort == "top":
        # Without a minimum vote count, films with a single 10/10 vote would be at the top.
        params["sort_by"] = "vote_average.desc"
        params["primary_release_date.lte"] = today.isoformat()
        params["vote_count.gte"] = top_votes
    else:  # new
        # Newest first, but only films already released and with a few votes.
        params["sort_by"] = "primary_release_date.desc"
        params["primary_release_date.lte"] = today.isoformat()
        params["vote_count.gte"] = new_votes
    return params


# Keep /trending, /genres and /browse above /{movie_id}, so they are not mistaken for a film number.
@router.get("/trending", response_model=list[MovieCard])
def trending():
    """What is new and popular right now, across Hollywood and world cinema, mixed together."""
    today = date.today()
    newest = (today - timedelta(days=RECENT_DAYS)).isoformat()
    soonest = (today + timedelta(days=UPCOMING_DAYS)).isoformat()

    def window(language: str) -> dict:
        return {
            "with_original_language": language,
            "sort_by": "popularity.desc",
            "include_adult": "false",
            "primary_release_date.gte": newest,
            "primary_release_date.lte": soonest,
        }

    # TMDB's own "trending this week" (two pages), and the most popular new films in each language.
    languages = ["hi", "en", "te", "ta", "ml", "kn", "ko", "ja"]
    jobs = [
        ("/trending/movie/week", {}, 1800),
        ("/trending/movie/week", {"page": 2}, 1800),
        *[("/discover/movie", window(lang), 1800) for lang in languages],
    ]
    answers = fetch_many(jobs)

    # TMDB's trending list also holds old films. Keep only the recent and upcoming ones.
    trend = [
        m
        for page in answers[:2]
        for m in page.get("results", [])
        if newest <= (m.get("release_date") or "") <= soonest
    ]
    by_language = [a.get("results", []) for a in answers[2:]]

    mixed = interleave([trend, *by_language], limit=12)
    return [to_card(m) for m in mixed]


@router.get("/genres", response_model=list[Genre])
def genres():
    """The list of genres for the filter. It almost never changes, so it is kept for a day."""
    data = tmdb.get("/genre/movie/list", ttl=86400)
    return [Genre(id=g["id"], name=g["name"]) for g in data["genres"]]


@router.get("/browse", response_model=BrowsePage)
def browse(
    genre: int | None = Query(None, gt=0),
    sort: Literal["popular", "top", "new", "upcoming"] = "popular",
    # A two-letter language code like "hi" (Hindi), "te" (Telugu), "ko" (Korean). Empty mixes many languages.
    language: str | None = Query(None, pattern="^[a-z]{2}$"),
    page: int = Query(1, ge=1, le=500),  # TMDB stops at page 500
):
    if language:
        data = tmdb.get("/discover/movie", _discover_params(sort, language, genre, page))
        return BrowsePage(
            page=data.get("page", page),
            total_pages=min(data.get("total_pages", 1), 500),
            movies=[to_card(m) for m in data["results"]],
        )

    # "All languages": take a few films from each language for this page, and mix them.
    tmdb_page = (page - 1) // STEPS_PER_TMDB_PAGE + 1
    start = ((page - 1) % STEPS_PER_TMDB_PAGE) * PER_LANGUAGE
    answers = fetch_many(
        [("/discover/movie", _discover_params(sort, lang, genre, tmdb_page), 1800) for lang in MIX_LANGUAGES]
    )
    lists = [(a.get("results") or [])[start : start + PER_LANGUAGE] for a in answers]
    mixed = _mix(lists)

    longest = max((a.get("total_pages", 1) for a in answers), default=1)
    return BrowsePage(
        page=page,
        total_pages=min(longest * STEPS_PER_TMDB_PAGE, 500),
        movies=[to_card(m) for m in mixed],
    )


@router.get("/{movie_id}", response_model=MovieDetail)
def detail(movie_id: int):
    m = tmdb.get(
        f"/movie/{movie_id}",
        {"append_to_response": "credits,release_dates,videos,watch/providers", "include_video_language": VIDEO_LANGUAGES},
        ttl=3600,
    )
    credits = m.get("credits") or {}

    # The whole director entry, so we have the name, the number for their page, and their photo.
    director = next((c for c in credits.get("crew", []) if c.get("job") == "Director"), None)
    cast = [
        CastMember(
            id=c["id"],
            name=c["name"],
            character=c.get("character") or None,
            # "h632" is TMDB's large size for people photos, so faces stay sharp.
            profile_url=tmdb.image(c.get("profile_path"), "h632"),
        )
        for c in credits.get("cast", [])[:12]
    ]

    # Is the film out yet? By its date if it has one, otherwise by TMDB's own status.
    release = m.get("release_date") or None
    released = (release <= date.today().isoformat()) if release else (m.get("status") == "Released")

    countries = [
        SHORT_COUNTRY.get(c["name"], c["name"]) for c in m.get("production_countries", []) if c.get("name")
    ]

    # IMDb rating, from OMDb. Only for films that are out. Empty if there is no key or no rating.
    imdb_id = m.get("imdb_id") or None
    imdb = omdb.imdb_info(imdb_id) if released else None

    return MovieDetail(
        id=m["id"],
        title=m.get("title") or "Untitled",
        tagline=m.get("tagline") or None,
        overview=m.get("overview") or None,
        year=_year(m.get("release_date")),
        release_date=release,
        released=released,
        runtime_min=m.get("runtime") or None,
        genres=[g["name"] for g in m.get("genres", [])],
        countries=countries,
        language=_language(m),
        age_rating=_age_rating(m),
        imdb_id=imdb_id,
        imdb_rating=imdb["rating"] if imdb else None,
        imdb_votes=imdb["votes"] if imdb else None,
        trailer_key=_trailer_key(m),
        poster_url=tmdb.image(m.get("poster_path")),
        backdrop_url=tmdb.image(m.get("backdrop_path"), "w1280"),
        stars=_stars(m.get("vote_average")),
        director=director["name"] if director else None,
        director_id=director["id"] if director else None,
        director_photo_url=tmdb.image(director.get("profile_path"), "h632") if director else None,
        crew=_crew(credits),
        cast=cast,
        watch=_watch(m) if released else {},
    )