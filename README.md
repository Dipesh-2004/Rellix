# Reelix

Reelix is a movie diary I built to log the films I watch. You can rate them, write a short review, keep a watchlist,
make lists, and follow other people to see what they're watching.

Live site: https://rellix-eosin.vercel.app

I'm a student and this is a learning project, so it's still growing and there are probably bugs. If you find one,
tell me.

## What it does

You can keep a diary of films with ratings and reviews, save films to a watchlist, make your own lists, and follow
other members. Each film page shows the cast, the trailer, where it's streaming, and the IMDb rating. People can
like and comment on reviews, and you get a notification when they do.

Sign up asks for your email and sends a 6-digit code, so fake emails can't make accounts. You can also sign in with
Google, reset a forgotten password by email, see which devices you're signed in on, and delete your own account.

Reviews are only visible to signed-in members. Profiles can be public or private.

There's also an admin page for members, reports, and visit numbers. Only admins can see the visit numbers.

## What it's made with

The frontend is React with Vite and Tailwind. The backend is FastAPI with SQLAlchemy and Alembic, and the database is
PostgreSQL on Neon. Film data comes from TMDB, and IMDb ratings come from OMDb. Emails go out through Brevo. The
frontend is hosted on Vercel and the backend on Render.

## Folders

```
Backend/    the FastAPI server (app/ has the code, migrations/ has the database changes)
frontend/   the React website
```

## Running it on your computer

You need Python, Node.js, and a PostgreSQL database. A free Neon database works fine.

Start with the backend:

```
cd Backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

On Mac or Linux the activate line is `source .venv/bin/activate`.

Next, make a file called `Backend/.env`. It needs these lines, with your own values:

```
DATABASE_URL=
JWT_SECRET=
FRONTEND_ORIGIN=http://localhost:5173
TMDB_READ_TOKEN=
```

`JWT_SECRET` has to be at least 32 characters. You can make one with:

```
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

These are optional:

```
OMDB_API_KEY=         IMDb ratings
GOOGLE_CLIENT_ID=     "Continue with Google"
BREVO_API_KEY=        sending emails
EMAIL_FROM=           the sender address, must be verified in Brevo
```

If you don't set an email key, the sign-up codes and reset links are printed in the backend terminal instead of being
sent. That's useful while testing.

Then create the tables and start the server:

```
alembic upgrade head
uvicorn app.main:app --reload
```

The backend runs at http://127.0.0.1:8000, and http://127.0.0.1:8000/docs lists every route.

Now the frontend, in a second terminal:

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. While developing, Vite sends anything under `/api` to the backend, so you don't need to
set anything else. If the site says it can't reach the server, the backend isn't running.

Please don't commit `.env` or `.env.local`. They have secrets in them.

## Changing the database

If you change a model, make sure it's exported in `Backend/app/models/__init__.py`, then run:

```
alembic revision --autogenerate -m "what changed"
alembic upgrade head
```

Open the new file in `Backend/migrations/versions/` before you upgrade and check it isn't empty. I forgot to export a
model once and got an empty migration, so now I always look.

## Putting it online

On Render I use `Backend` as the root directory, `pip install -r requirements.txt` as the build command, and this as
the start command:

```
uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"
```

The settings from the `.env` section go into Render's environment page. On Vercel the root directory is `frontend`,
and I set `VITE_API_URL` to the Render address, with no slash at the end. After changing a Vercel variable, redeploy,
because it's built into the site.

`FRONTEND_ORIGIN` on Render has to match the Vercel address exactly, and the same address has to be added to the
authorised JavaScript origins in the Google OAuth settings.

Render's free plan goes to sleep when nobody visits, so the first load after a break can take around a minute.

## Credits

Film information, cast, crew, and trailers come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB
API but is not endorsed or certified by TMDB. Streaming availability is from JustWatch. IMDb ratings come through the
OMDb API, and IMDb is a trademark of its owner. Reelix isn't affiliated with it.