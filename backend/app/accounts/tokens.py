"""Checks sign-in tokens, with one checker for Supabase and one for local mode (spec BR-15)."""

from dataclasses import dataclass
from typing import Any, Protocol

import jwt
from jwt import PyJWKClient
from jwt.exceptions import PyJWKClientConnectionError, PyJWKSetError

SUPABASE_ALGORITHMS = ["ES256", "RS256"]
SUPABASE_AUDIENCE = SUPABASE_ROLE = "authenticated"
# Remembered this long, so a short outage at Supabase goes unnoticed. A key ID that isn't
# among them is looked up again, at most every 30 seconds, so a new key is soon picked up and
# made-up key IDs can't flood Supabase with requests.
KEYS_REMEMBERED_SECONDS = 3600
KEYS_TIMEOUT_SECONDS = 5
# Two computers' clocks are rarely exactly the same.
CLOCK_LEEWAY_SECONDS = 10

LOCAL_ALGORITHM = "HS256"
LOCAL_ISSUER = "accountable-local"
# Not a secret: it only signs made-up teammates in to made-up data. It stays the same so that
# restarting the backend doesn't sign you out.
LOCAL_KEY = "only for the sample teammates in local mode"


class InvalidToken(Exception):
    """The token doesn't prove who is asking."""


class SignInUnavailable(Exception):
    """Supabase's keys can't be fetched, so nobody can tell whether the token is good."""


@dataclass(frozen=True)
class TokenPerson:
    """Who a token belongs to."""

    id: str
    email: str
    name: str | None


class TokenChecker(Protocol):
    def person(self, token: str) -> TokenPerson: ...


class SupabaseTokens:
    def __init__(self, supabase_url: str):
        self._issuer = f"{supabase_url}/auth/v1"
        self._keys = PyJWKClient(
            f"{self._issuer}/.well-known/jwks.json",
            lifespan=KEYS_REMEMBERED_SECONDS,
            timeout=KEYS_TIMEOUT_SECONDS,
        )

    def person(self, token: str) -> TokenPerson:
        try:
            claims = jwt.decode(
                token,
                self._key_for(token),
                algorithms=SUPABASE_ALGORITHMS,
                audience=SUPABASE_AUDIENCE,
                issuer=self._issuer,
                leeway=CLOCK_LEEWAY_SECONDS,
                options={"require": ["exp", "iss", "aud", "sub"]},
            )
        except jwt.PyJWTError as error:
            raise InvalidToken(str(error)) from error
        if claims.get("is_anonymous") or claims.get("role") != SUPABASE_ROLE:
            raise InvalidToken("The token isn't for a signed-in person")
        metadata = claims.get("user_metadata")
        name = metadata.get("display_name") if isinstance(metadata, dict) else None
        return _person(claims, name)

    def _key_for(self, token: str) -> jwt.PyJWK:
        header = jwt.get_unverified_header(token)
        if header.get("alg") not in SUPABASE_ALGORITHMS or "kid" not in header:
            raise InvalidToken("The token isn't signed the way Supabase signs them")
        try:
            return self._keys.get_signing_key(header["kid"])
        except (PyJWKClientConnectionError, PyJWKSetError, ValueError) as error:
            raise SignInUnavailable("Can't fetch Supabase's public keys") from error


class LocalTokens:
    def person(self, token: str) -> TokenPerson:
        try:
            claims = jwt.decode(
                token,
                LOCAL_KEY,
                algorithms=[LOCAL_ALGORITHM],
                issuer=LOCAL_ISSUER,
                options={"require": ["exp", "iss", "sub"]},
            )
        except jwt.PyJWTError as error:
            raise InvalidToken(str(error)) from error
        return _person(claims, claims.get("name"))


def _person(claims: dict[str, Any], name: object) -> TokenPerson:
    email = claims.get("email")
    if not isinstance(email, str) or not email:
        raise InvalidToken("The token has no email")
    trimmed = name.strip() if isinstance(name, str) else ""
    return TokenPerson(id=claims["sub"], email=email, name=trimmed or None)
