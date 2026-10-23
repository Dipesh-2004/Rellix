import jwt
from fastapi import HTTPException, status
from jwt import PyJWKClient
from jwt.exceptions import PyJWKClientConnectionError

from .config import get_settings

# Google publishes the public keys that sign its tokens. The client remembers them for a while.
_keys = PyJWKClient("https://www.googleapis.com/oauth2/v3/certs", cache_keys=True)
_ISSUERS = {"https://accounts.google.com", "accounts.google.com"}


def verify_google_token(credential: str) -> dict:
    """Check that this token was really made by Google for the Reelix website. Returns its details."""
    client_id = get_settings().google_client_id
    if not client_id:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Google sign-in is not set up yet.")

    bad = HTTPException(status.HTTP_401_UNAUTHORIZED, "We couldn't verify your Google sign-in. Please try again.")
    try:
        key = _keys.get_signing_key_from_jwt(credential)
        claims = jwt.decode(
            credential,
            key.key,
            algorithms=["RS256"],
            audience=client_id,  # the token must have been made for OUR website
            leeway=10,
            options={"require": ["exp", "iss", "aud", "sub"]},
        )
    except PyJWKClientConnectionError:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Couldn't reach Google. Try again in a moment.")
    except jwt.PyJWTError:
        raise bad

    # Only accept an email address that Google itself has confirmed.
    if claims.get("iss") not in _ISSUERS or claims.get("email_verified") is not True or not claims.get("email"):
        raise bad
    return claims