import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status


class RateLimit:
    """Allow only `limit` tries per `window` seconds from one internet address.

    The counts live in the server's memory. They reset when the server restarts, and each
    server process counts on its own. That is enough to stop password guessing and floods.
    """

    def __init__(self, name: str, limit: int, window: int):
        self.name = name
        self.limit = limit
        self.window = window
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)

    def __call__(self, request: Request) -> None:
        # Note for later: behind a hosting proxy this is the proxy's address unless the server
        # is started with proxy headers on. We will handle that when we put the site online.
        who = request.client.host if request.client else "unknown"
        key = (self.name, who)
        now = time.monotonic()

        hits = self._hits[key]
        while hits and now - hits[0] > self.window:
            hits.popleft()

        if len(hits) >= self.limit:
            wait = int(self.window - (now - hits[0])) + 1
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "Too many tries. Please wait a little and try again.",
                headers={"Retry-After": str(wait)},
            )

        hits.append(now)

        # Keep memory small: now and then, forget addresses that have been quiet for a while.
        if len(self._hits) > 5000:
            for k in [k for k, v in self._hits.items() if not v or now - v[-1] > self.window]:
                del self._hits[k]


login_limit = RateLimit("login", limit=10, window=60)
signup_limit = RateLimit("signup", limit=10, window=60 * 60)
google_limit = RateLimit("google", limit=20, window=60)
forgot_limit = RateLimit("forgot", limit=5, window=15 * 60)
reset_limit = RateLimit("reset", limit=10, window=15 * 60)
email_code_limit = RateLimit("email_code", limit=8, window=15 * 60)
code_verify_limit = RateLimit("code_verify", limit=30, window=15 * 60)