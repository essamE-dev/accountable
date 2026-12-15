import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend.app.accounts.people import initials
from backend.app.accounts.tokens import InvalidToken, SignInUnavailable, TokenPerson
from backend.app.core import db, tables
from backend.app.main import create_app
from backend.app.seed.names import TEAMMATES
from backend.tests.conftest import DANIEL, MAYA

SECRET = "hunter2-do-not-print"
SIGN_IN = "/api/local-sign-in"


@pytest.fixture
def team_app(monkeypatch, tmp_path):
    """The app outside local mode. It never starts up, so it never opens a database."""
    from backend.app import web

    (tmp_path / "index.html").write_text("app")
    monkeypatch.setattr(web, "BUILT_FRONTEND", tmp_path)
    monkeypatch.delenv("ACCOUNTABLE_MODE")
    monkeypatch.setenv("DATABASE_URL", f"postgresql://me:{SECRET}@localhost/none")
    monkeypatch.setenv("SUPABASE_URL", "https://abc.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
    return TestClient(create_app())


def people_rows():
    with db.get_engine().connect() as conn:
        return [dict(row) for row in conn.execute(select(tables.people)).mappings()]


class TokensFor:
    """Stands in for the token checker: every token belongs to this person."""

    def __init__(self, person: TokenPerson):
        self.tokens_person = person

    def person(self, _token: str) -> TokenPerson:
        return self.tokens_person


class TokensThatFail:
    def __init__(self, error: Exception):
        self.error = error

    def person(self, _token: str) -> TokenPerson:
        raise self.error


def test_config_in_local_mode_gives_details_that_sign_in(anonymous):
    config = anonymous.get("/api/config").json()
    assert set(config) == {"local", "email", "password"}
    assert config["local"] is True
    assert config["email"] == TEAMMATES[0]["email"]
    reply = anonymous.post(SIGN_IN, json={"email": config["email"], "password": config["password"]})
    assert reply.status_code == 200
    headers = {"Authorization": f"Bearer {reply.json()['token']}"}
    assert anonymous.get("/api/me", headers=headers).json()["name"] == TEAMMATES[0]["name"]


def test_config_outside_local_mode_never_gives_the_database_address(team_app):
    response = team_app.get("/api/config")
    assert response.json() == {
        "local": False,
        "supabase_url": "https://abc.supabase.co",
        "publishable_key": "sb_publishable_test",
    }
    assert SECRET not in response.text


def test_local_sign_in_ignores_case_and_spaces_in_the_email(anonymous):
    password = anonymous.get("/api/config").json()["password"]
    email = f"  {TEAMMATES[1]['email'].upper()} "
    reply = anonymous.post(SIGN_IN, json={"email": email, "password": password})
    assert reply.status_code == 200


def test_local_sign_in_refuses_a_wrong_password_or_an_unknown_email(anonymous):
    config = anonymous.get("/api/config").json()
    for email, password in [
        (config["email"], "wrong"),
        (config["email"], ""),
        ("nobody@example.com", config["password"]),
    ]:
        reply = anonymous.post(SIGN_IN, json={"email": email, "password": password})
        assert reply.status_code == 401
        assert "token" not in reply.json()


def test_local_sign_in_does_not_exist_outside_local_mode(team_app):
    reply = team_app.post(SIGN_IN, json={"email": TEAMMATES[0]["email"], "password": "x"})
    assert reply.status_code == 404


def test_me_gives_the_signed_in_person(client):
    assert client.get("/api/me").json() == {
        "id": TEAMMATES[0]["id"],
        "name": "Maya Torres",
        "email": "maya.torres@example.com",
        "initials": "MT",
    }


@pytest.mark.parametrize(
    "name,email,expected",
    [
        ("Maya Torres", "x@example.com", "MT"),
        ("maya de la torres", "x@example.com", "MT"),
        ("Maya", "x@example.com", "M"),
        ("élan  vital", "x@example.com", "ÉV"),
        (None, "sam@example.com", "S"),
    ],
)
def test_initials(name, email, expected):
    assert initials(name, email) == expected


def test_a_person_is_added_once_and_then_left_alone(client):
    assert people_rows() == []
    client.get("/api/me")
    [added] = people_rows()
    assert added["name"] == "Maya Torres"
    client.get("/api/deals")
    assert people_rows() == [added]


def test_a_changed_name_or_email_is_saved(client):
    client.get("/api/me")
    person_id = TEAMMATES[0]["id"]
    for name, email in [("Maya Hill", "maya@example.com"), (None, "maya.hill@example.com")]:
        changed = TokenPerson(id=person_id, email=email, name=name)
        client.app.state.tokens = TokensFor(changed)
        assert client.get("/api/me").json()["email"] == email
        [row] = people_rows()
        assert (row["id"], row["name"], row["email"]) == (person_id, name, email)


def test_someone_named_in_the_request_is_ignored(client, make):
    client.get("/api/me", headers=DANIEL)
    daniel = TEAMMATES[1]["id"]
    body = {"name": "Acme Ltd", "created_by": daniel, "updated_by": daniel, "user_id": daniel}
    created = client.post(
        f"/api/organizations?user_id={daniel}", json=body, headers={"X-User": daniel}
    ).json()
    assert (created["created_by"], created["updated_by"]) == ("Maya Torres", "Maya Torres")
    updated = client.put(f"/api/organizations/{created['id']}", json=body).json()
    assert updated["updated_by"] == "Maya Torres"


@pytest.mark.parametrize(
    "error,status", [(InvalidToken("no"), 401), (SignInUnavailable("down"), 503)]
)
def test_a_bad_token_is_401_and_supabase_out_of_reach_is_503(client, error, status):
    client.app.state.tokens = TokensThatFail(error)
    response = client.get("/api/deals")
    assert response.status_code == status
    assert response.json().keys() == {"detail"}
    assert people_rows() == []


@pytest.mark.parametrize(
    "header", [None, "", "Bearer", "Bearer ", MAYA["Authorization"].replace("Bearer", "Basic")]
)
def test_a_missing_or_badly_formed_header_is_401(anonymous, header):
    headers = {} if header is None else {"Authorization": header}
    response = anonymous.get("/api/me", headers=headers)
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
