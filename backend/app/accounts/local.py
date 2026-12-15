"""Local mode's sign-in, for the made-up teammates in the sample data (spec SD-4, API-13)."""

from datetime import UTC, datetime, timedelta

import jwt

from backend.app.accounts.tokens import LOCAL_ALGORITHM, LOCAL_ISSUER, LOCAL_KEY
from backend.app.seed.names import TEAMMATES

# Not a secret: the sign-in screen fills it in for you.
LOCAL_PASSWORD = "sample-teammate"
# Nothing renews a local token, so it lasts long enough to stay signed in.
TOKEN_LIFETIME = timedelta(days=30)


def sign_in(email: str, password: str) -> str | None:
    """A token for the teammate with this email, or None if the details are wrong."""
    wanted = email.strip().casefold()
    teammate = next((t for t in TEAMMATES if t["email"] == wanted), None)
    if teammate is None or password != LOCAL_PASSWORD:
        return None
    return issue_token(teammate)


def issue_token(teammate: dict[str, str]) -> str:
    claims = {
        "iss": LOCAL_ISSUER,
        "sub": teammate["id"],
        "email": teammate["email"],
        "name": teammate["name"],
        "exp": datetime.now(UTC) + TOKEN_LIFETIME,
    }
    return jwt.encode(claims, LOCAL_KEY, algorithm=LOCAL_ALGORITHM)
