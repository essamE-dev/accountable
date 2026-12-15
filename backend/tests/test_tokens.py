import base64
import hashlib
import hmac
import json
import time
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from jwt import jwks_client
from jwt.algorithms import ECAlgorithm, RSAAlgorithm

from backend.app.accounts.local import issue_token
from backend.app.accounts.tokens import (
    InvalidToken,
    LocalTokens,
    SignInUnavailable,
    SupabaseTokens,
    TokenPerson,
)
from backend.app.seed.names import TEAMMATES

EC_KEY = ec.generate_private_key(ec.SECP256R1())
NEW_KEY = ec.generate_private_key(ec.SECP256R1())
RSA_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


def public_jwk(key, kid: str) -> dict:
    algorithm = RSAAlgorithm if isinstance(key, rsa.RSAPrivateKey) else ECAlgorithm
    jwk = algorithm.to_jwk(key.public_key(), as_dict=True)
    return {**jwk, "kid": kid, "use": "sig"}


class FakeSupabase:
    """Serves a project's public keys from this computer, at the address Supabase uses."""

    def __init__(self) -> None:
        self.keys = [public_jwk(EC_KEY, "ec-1"), public_jwk(RSA_KEY, "rsa-1")]
        self.body: bytes | None = None
        self.requests = 0
        fake = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self) -> None:
                fake.requests += 1
                found = self.path == "/auth/v1/.well-known/jwks.json"
                self.send_response(200 if found else 404)
                self.end_headers()
                self.wfile.write(fake.body or json.dumps({"keys": fake.keys}).encode())

            def log_message(self, format: str, *args) -> None:
                pass

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_port}"
        self.thread = Thread(target=self.server.serve_forever, args=(0.01,), daemon=True)
        self.thread.start()

    def stop(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()


@pytest.fixture
def supabase() -> Iterator[FakeSupabase]:
    fake = FakeSupabase()
    yield fake
    fake.stop()


@pytest.fixture
def tokens(supabase) -> SupabaseTokens:
    return SupabaseTokens(supabase.url)


def claims(supabase, **changes) -> dict:
    now = datetime.now(UTC)
    values = {
        "iss": f"{supabase.url}/auth/v1",
        "aud": "authenticated",
        "role": "authenticated",
        "sub": "user-1",
        "email": "maya@example.com",
        "is_anonymous": False,
        "user_metadata": {"display_name": " Maya Torres "},
        "iat": now,
        "exp": now + timedelta(hours=1),
        **changes,
    }
    return {name: value for name, value in values.items() if value is not None}


def sign(payload: dict, key=EC_KEY, algorithm: str = "ES256", kid: str = "ec-1") -> str:
    return jwt.encode(payload, key, algorithm=algorithm, headers={"kid": kid})


def sign_with_secret(body: str, secret: bytes, kid: str) -> str:
    """By hand, because PyJWT refuses to use a public key as a shared secret."""

    def encode(data: bytes) -> str:
        return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

    header = encode(json.dumps({"alg": "HS256", "typ": "JWT", "kid": kid}).encode())
    signature = hmac.digest(secret, f"{header}.{body}".encode(), hashlib.sha256)
    return f"{header}.{body}.{encode(signature)}"


def test_a_good_token_gives_the_person(supabase, tokens):
    assert tokens.person(sign(claims(supabase))) == TokenPerson(
        id="user-1", email="maya@example.com", name="Maya Torres"
    )


def test_a_token_signed_with_rs256_passes_too(supabase, tokens):
    token = sign(claims(supabase), RSA_KEY, "RS256", "rsa-1")
    assert tokens.person(token).id == "user-1"


@pytest.mark.parametrize("metadata", [None, {}, {"display_name": "  "}, {"display_name": 7}, "x"])
def test_a_person_without_a_usable_name_has_none(supabase, tokens, metadata):
    assert tokens.person(sign(claims(supabase, user_metadata=metadata))).name is None


@pytest.mark.parametrize(
    "changes",
    [
        {"exp": datetime.now(UTC) - timedelta(minutes=5)},
        {"exp": None},
        {"is_anonymous": True},
        {"role": "anon"},
        {"role": "service_role"},
        {"aud": "something-else"},
        {"aud": None},
        {"iss": "https://another-project.supabase.co/auth/v1"},
        {"iss": None},
        {"sub": None},
        {"email": None},
        {"email": ""},
    ],
    ids=lambda changes: "-".join(f"{name}={value}"[:30] for name, value in changes.items()),
)
def test_a_token_with_the_wrong_details_is_refused(supabase, tokens, changes):
    with pytest.raises(InvalidToken):
        tokens.person(sign(claims(supabase, **changes)))


def test_forged_tokens_are_refused(supabase, tokens):
    payload = claims(supabase)
    good = sign(payload)
    header, body, signature = good.split(".")
    other_body = sign(claims(supabase, sub="user-2")).split(".")[1]
    public_pem = RSA_KEY.public_key().public_bytes(
        serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
    )
    for forged in (
        sign(payload, key=NEW_KEY),  # signed with somebody else's key, under this project's key ID
        sign(payload, kid="unknown"),
        sign(payload, kid="rsa-1"),  # the wrong kind of signature for that key
        jwt.encode(payload, EC_KEY, algorithm="ES256"),  # no key ID
        jwt.encode(payload, "", algorithm="none", headers={"kid": "ec-1"}),
        # The public key used as if it were a shared secret.
        sign_with_secret(body, public_pem, kid="rsa-1"),
        f"{header}.{other_body}.{signature}",
        f"{header}.{body}.",
        "not-a-token",
        "",
    ):
        with pytest.raises(InvalidToken):
            tokens.person(forged)


def test_a_local_token_is_refused_outside_local_mode(tokens):
    with pytest.raises(InvalidToken):
        tokens.person(issue_token(TEAMMATES[0]))


def test_supabase_out_of_reach_is_not_the_same_as_a_bad_token(supabase, tokens):
    token = sign(claims(supabase))
    supabase.stop()
    with pytest.raises(SignInUnavailable):
        tokens.person(token)


@pytest.mark.parametrize("body", [b"<html>Down for maintenance</html>", b'{"keys": []}'])
def test_an_answer_without_keys_counts_as_out_of_reach(supabase, tokens, body):
    supabase.body = body
    with pytest.raises(SignInUnavailable):
        tokens.person(sign(claims(supabase)))


def test_the_keys_are_remembered_so_a_short_outage_goes_unnoticed(supabase, tokens):
    token = sign(claims(supabase))
    tokens.person(token)
    supabase.stop()
    assert tokens.person(token).id == "user-1"
    assert supabase.requests == 1


def test_a_changed_key_is_fetched_again(supabase, tokens, monkeypatch):
    tokens.person(sign(claims(supabase)))
    supabase.keys = [public_jwk(NEW_KEY, "ec-2")]
    # PyJWT waits 30 seconds between fetches for key IDs it doesn't know.
    later = SimpleNamespace(monotonic=lambda: time.monotonic() + 31)
    monkeypatch.setattr(jwks_client, "time", later)
    assert tokens.person(sign(claims(supabase), NEW_KEY, kid="ec-2")).id == "user-1"


def test_a_local_token_gives_the_teammate():
    teammate = TEAMMATES[1]
    assert LocalTokens().person(issue_token(teammate)) == TokenPerson(**teammate)


def test_local_mode_refuses_other_tokens(supabase):
    with pytest.raises(InvalidToken):
        LocalTokens().person(sign(claims(supabase)))
    with pytest.raises(InvalidToken):
        LocalTokens().person(jwt.encode({"sub": "x"}, "a different key" * 3, algorithm="HS256"))
