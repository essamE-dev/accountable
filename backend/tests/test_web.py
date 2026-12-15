import pytest
from fastapi.testclient import TestClient

from backend.app import web
from backend.app.main import create_app

PAGE = "<!doctype html><title>Accountable</title>"


@pytest.fixture
def team_app(tmp_path, monkeypatch):
    """The app as Render runs it, with a small stand-in for the built frontend."""
    built = tmp_path / "project" / "dist"
    (built / "assets").mkdir(parents=True)
    (built / "index.html").write_text(PAGE)
    (built / "assets" / "app-1a2b.js").write_text("console.log('app')")
    (built.parent / "private.txt").write_text("private")
    monkeypatch.setattr(web, "BUILT_FRONTEND", built)
    monkeypatch.delenv("ACCOUNTABLE_MODE")
    monkeypatch.setenv("DATABASE_URL", "postgresql://nobody@localhost/none")
    monkeypatch.setenv("SUPABASE_URL", "https://abc.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
    return TestClient(create_app())  # no `with`, so it never starts up or opens the database


@pytest.mark.parametrize("address", ["/", "/deals/3", "/no/such/page", "/docs", "/openapi.json"])
def test_any_page_address_gives_the_app(team_app, address):
    response = team_app.get(address)
    assert response.status_code == 200
    assert response.text == PAGE
    # So a browser asks for the page again after a deploy, and finds the new files.
    assert response.headers["cache-control"] == "no-cache"


def test_a_built_file_is_served(team_app):
    response = team_app.get("/assets/app-1a2b.js")
    assert response.text == "console.log('app')"
    assert "javascript" in response.headers["content-type"]


def test_a_missing_built_file_is_a_404_and_not_the_app(team_app):
    assert team_app.get("/assets/old-9f8e.js").status_code == 404


@pytest.mark.parametrize("method", ["GET", "POST", "PUT", "DELETE"])
@pytest.mark.parametrize("address", ["/api", "/api/", "/api/nope", "/api/nope/3"])
def test_an_unknown_api_address_is_a_404(team_app, method, address):
    response = team_app.request(method, address)
    assert response.status_code == 404
    assert response.headers["content-type"] == "application/json"


@pytest.mark.parametrize(
    "address", ["/../private.txt", "/%2e%2e/private.txt", "/assets/..%2f..%2fprivate.txt"]
)
def test_no_file_outside_the_build_is_served(team_app, address):
    assert "private" not in team_app.get(address).text


def test_the_api_docs_are_in_local_mode_only(team_app, monkeypatch):
    assert team_app.app.docs_url is None and team_app.app.openapi_url is None
    monkeypatch.setenv("ACCOUNTABLE_MODE", "local")
    assert "swagger" in TestClient(create_app()).get("/docs").text
