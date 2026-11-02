import json
import urllib.error
import urllib.request

from .config import get_settings

RESEND_URL = "https://api.resend.com/emails"


def send_email(to: str, subject: str, html: str, text: str) -> bool:
    """Send one email through Resend. Never raises: returns True if it was sent.

    With no RESEND_API_KEY set, the email is printed in the terminal instead,
    so password reset can be tried locally.
    """
    settings = get_settings()

    if not settings.resend_api_key:
        print("--- EMAIL (not sent: no RESEND_API_KEY) ---")
        print(f"To: {to}")
        print(f"Subject: {subject}")
        print()
        print(text)
        print("---")
        return False

    payload = json.dumps(
        {
            "from": settings.email_from,
            "to": [to],
            "subject": subject,
            "html": html,
            "text": text,
        }
    ).encode("utf-8")

    request = urllib.request.Request(
        RESEND_URL,
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Bearer {settings.resend_api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            # Resend sits behind Cloudflare, which blocks the default "Python-urllib" agent (error 1010).
            "User-Agent": "reelix/1.0",
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=10):
            return True
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", "replace")
        print(f"Resend refused the email: {err.code} {detail}")
    except Exception as err:  # network down, timeout, and so on
        print(f"Could not reach Resend: {err}")
    return False