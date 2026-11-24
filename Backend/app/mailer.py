import json
import urllib.error
import urllib.request
from email.utils import parseaddr

from .config import get_settings

BREVO_URL = "https://api.brevo.com/v3/smtp/email"
RESEND_URL = "https://api.resend.com/emails"


def _post(url: str, headers: dict, payload: dict, provider: str) -> bool:
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            # Both services sit behind Cloudflare, which blocks the default "Python-urllib" agent (error 1010).
            "User-Agent": "reelix/1.0",
            **headers,
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=10):
            return True
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", "replace")
        print(f"{provider} refused the email: {err.code} {detail}")
    except Exception as err:  # network down, timeout, and so on
        print(f"Could not reach {provider}: {err}")
    return False


def send_email(to: str, subject: str, html: str, text: str) -> bool:
    """Send one email. Never raises: returns True if it was sent.

    Uses Brevo if BREVO_API_KEY is set, otherwise Resend if RESEND_API_KEY is set.
    With neither, the email is printed in the terminal so password reset can be tried locally.
    """
    settings = get_settings()

    if settings.brevo_api_key:
        name, address = parseaddr(settings.email_from)
        sender = {"email": address}
        if name:
            sender["name"] = name
        return _post(
            BREVO_URL,
            {"api-key": settings.brevo_api_key},
            {
                "sender": sender,
                "to": [{"email": to}],
                "subject": subject,
                "htmlContent": html,
                "textContent": text,
            },
            "Brevo",
        )

    if settings.resend_api_key:
        return _post(
            RESEND_URL,
            {"Authorization": f"Bearer {settings.resend_api_key}"},
            {"from": settings.email_from, "to": [to], "subject": subject, "html": html, "text": text},
            "Resend",
        )

    print("--- EMAIL (not sent: no BREVO_API_KEY or RESEND_API_KEY) ---")
    print(f"To: {to}")
    print(f"Subject: {subject}")
    print()
    print(text)
    print("---")
    return False