# Reelix

Reelix is a movie diary and discovery site. Log the films you watch, rate and review them, build watchlists and
lists, follow other members, and find what to watch next.

## Features

- **Diary, ratings and reviews.** Reviews are shown only to signed-in members.
- **Likes and comments** on reviews, with notifications in a bell menu.
- **Watchlist, custom lists and "Interested"** (films you are waiting for).
- **Follow members**, a community page, and profiles that can be public or private.
- **Film pages** with cast, crew, trailers, where to watch, and IMDb ratings.
- **Search** for films and people, plus recommendations.
- **Accounts:** sign up with an emailed 6-digit code, sign in with email or Google, reset a forgotten password by
  email, see and end your signed-in devices, and delete your own account.
- **Admin tools:** member list, reports and review moderation, and visit statistics (admins only).

## Built with

| Part     | Tools                                                                      |
| -------- | -------------------------------------------------------------------------- |
| Frontend | React 19, Vite, Tailwind CSS v4, React Router                              |
| Backend  | FastAPI, SQLAlchemy 2, Alembic, Pydantic                                   |
| Database | PostgreSQL (Neon)                                                          |
| Data     | TMDB (films, cast, trailers), OMDb (IMDb ratings), JustWatch (streaming)   |
| Email    | Brevo (or Resend) for sign-up codes and password reset links               |
| Hosting  | Vercel (frontend), Render (backend)                                        |

## Project layout

```
Reelix/
├── Backend/              FastAPI app
│   ├── app/              routers, models, schemas, security, mailer
│   ├── migrations/       Alembic migrations
│   └── requirements.txt
└── frontend/             React app
    └── src/              pages, components, auth, lib
```

## Run it on your computer

You need Python 3.12 or newer, Node.js, and a PostgreSQL database (a free Neon project works).

### 1. Backend

```bash
cd Backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
```

Create a file named `Backend/.env` with your own values (see the table below), then create the tables and start the
server:

```bash
alembic upgrade head
uvicorn app.main:app --reload
```

The API runs at http://127.0.0.1:8000. Interactive API docs are at http://127.0.0.1:8000/docs.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The site runs at http://localhost:5173. In development, Vite forwards requests from `/api` to the backend on port
8000, so no extra setting is needed. If the site shows "Cannot reach the server", the backend is not running.

## Settings

### Backend (`Backend/.env`)

| Name               | Needed?  | What it is                                                                 |
| ------------------ | -------- | -------------------------------------------------------------------------- |
| `DATABASE_URL`     | Required | PostgreSQL connection string                                               |
| `JWT_SECRET`       | Required | A long random secret, at least 32 characters                               |
| `FRONTEND_ORIGIN`  | Required | The website's address, with no slash at the end (`http://localhost:5173`)  |
| `TMDB_READ_TOKEN`  | Needed for films | TMDB API read access token                                         |
| `OMDB_API_KEY`     | Optional | IMDb ratings through OMDb                                                  |
| `GOOGLE_CLIENT_ID` | Optional | Turns on "Continue with Google"                                            |
| `BREVO_API_KEY`    | Optional | Sends emails through Brevo                                                 |
| `RESEND_API_KEY`   | Optional | Sends emails through Resend if Brevo is not set                            |
| `EMAIL_FROM`       | Optional | The sender, for example `Reelix <you@example.com>`. It must be a verified sender |

With no email key set, emails (sign-up codes and password reset links) are printed in the backend terminal instead
of being sent, which is handy while building.

Make a secret with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### Frontend (`frontend/.env.local`)

| Name           | What it is                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | The backend's address in production (no slash at the end, no `/api`). Not needed locally.   |

Also add the variable the Google sign-in button reads for its client ID, if you use Google sign-in.

> **Never commit `.env` or `.env.local`.** They hold secrets and are ignored by git.

## Database changes

Change a model in `Backend/app/models`, make sure it is exported in `Backend/app/models/__init__.py`, then:

```bash
alembic revision --autogenerate -m "describe the change"
alembic upgrade head
```

Open the new file in `Backend/migrations/versions/` and check it is not empty before running `upgrade`.

## Deploying

- **Backend on Render:** Root Directory `Backend`, Build Command `pip install -r requirements.txt`, Start Command
  `uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"`, Health Check Path
  `/health`. Add the backend settings above in Render's Environment page.
- **Frontend on Vercel:** Root Directory `frontend`, and set `VITE_API_URL` to the Render address. After changing
  an environment variable, redeploy, because the value is built into the site.
- Set `FRONTEND_ORIGIN` on Render to the exact Vercel address, and add that address to the Google OAuth client's
  **Authorized JavaScript origins**.
- Render's free plan sleeps when idle, so the first visit after a break can take about a minute.

## Security notes

- Passwords are hashed with Argon2. Sign-in uses a short-lived access token and rotating refresh tokens.
- Sign-up, sign-in, password reset and email codes are rate limited.
- Reviews are only returned by the API to signed-in members, and admin routes check the role on the server.

## Credits

- Film information, cast, crew and trailers: [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but
  is not endorsed or certified by TMDB.
- Streaming availability: JustWatch.
- IMDb ratings: the OMDb API. IMDb is a trademark of its owner, and Reelix is not affiliated with it.