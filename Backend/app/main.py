from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session
from .routers import feed
from .routers import follows
from .routers import reports
from .routers import avatars
from .routers import admin
from .routers import interests
from .routers import people
from .routers import notifications

from .config import get_settings
from .db import get_db
from .routers import (
    auth,
    community,
    diary,
    likes,
    lists,
    movies,
    password,
    profiles,
    recommendations,
    search,
    stats,
    users,
    visits,
    watchlist,
)

settings = get_settings()

app = FastAPI(title="Reelix API")

# Only the Reelix website is allowed to call this API from a browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(password.router)
app.include_router(users.router)
app.include_router(profiles.router)
app.include_router(movies.router)
app.include_router(community.router)
app.include_router(search.router)
app.include_router(diary.router)
app.include_router(watchlist.router)
app.include_router(likes.router)
app.include_router(lists.router)
app.include_router(stats.router)
app.include_router(recommendations.router)
app.include_router(feed.router)
app.include_router(follows.router)
app.include_router(reports.router)
app.include_router(avatars.router)
app.include_router(admin.router)
app.include_router(interests.router)
app.include_router(people.router)
app.include_router(notifications.router)
app.include_router(visits.router)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    db.execute(text("select 1"))
    return {"status": "ok", "database": "connected"}