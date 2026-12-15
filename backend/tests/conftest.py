import os
from collections.abc import Iterator
from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from backend.app.accounts.local import issue_token
from backend.app.core import clock, db
from backend.app.core.migrate import migrate
from backend.app.main import create_app
from backend.app.seed.names import TEAMMATES

FIXED_NOW = datetime(2026, 12, 9, 10, 0, 0)
SUPABASE_SETTINGS = ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY")
MAX_SECONDS = 1


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    """Fail a test that takes a second or more (spec TS-2). CI's machine is too slow to judge."""
    outcome = yield
    report = outcome.get_result()
    if report.passed and call.duration >= MAX_SECONDS and not os.environ.get("CI"):
        report.outcome = "failed"
        report.longrepr = f"{item.nodeid} took {call.duration:.2f}s in {call.when} (spec TS-2)"


@pytest.fixture(autouse=True)
def fresh_database(tmp_path, monkeypatch) -> Iterator[None]:
    """Local mode, a fresh temporary database and a fixed date (9 Dec 2026) for each test."""
    for name in (*SUPABASE_SETTINGS, "RENDER"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("ACCOUNTABLE_MODE", "local")
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    db.dispose_engine()
    migrate()
    clock.fix(FIXED_NOW)
    yield
    clock.fix(None)
    db.dispose_engine()


def signed_in_as(teammate: dict[str, str]) -> dict[str, str]:
    """The header a browser sends once this sample teammate has signed in."""
    return {"Authorization": f"Bearer {issue_token(teammate)}"}


MAYA, DANIEL, REBECCA = (signed_in_as(teammate) for teammate in TEAMMATES)


@pytest.fixture
def anonymous() -> Iterator[TestClient]:
    """The app, with nobody signed in."""
    with TestClient(create_app()) as test_client:
        yield test_client


@pytest.fixture
def client(anonymous) -> TestClient:
    """The app, signed in as Maya Torres. Pass headers=DANIEL to ask as someone else."""
    anonymous.headers.update(MAYA)
    return anonymous


@pytest.fixture
def make(client):
    """Helpers that create records through the API and return their JSON."""

    class Maker:
        def org(self, **fields):
            body = {"name": "Acme Ltd", **fields}
            response = client.post("/api/organizations", json=body)
            assert response.status_code == 201, response.text
            return response.json()

        def contact(self, organization_id, **fields):
            body = {
                "name": "Dana Whitfield",
                "email": "dana@acme.com",
                "organization_id": organization_id,
                "status": "lead",
                **fields,
            }
            response = client.post("/api/contacts", json=body)
            assert response.status_code == 201, response.text
            return response.json()

        def deal(self, organization_id, contact_id, **fields):
            body = {
                "name": "Multi-site licence",
                "organization_id": organization_id,
                "contact_id": contact_id,
                "stage": "new",
                "value": 12500,
                "close_date": "2027-01-31",
                **fields,
            }
            response = client.post("/api/deals", json=body)
            assert response.status_code == 201, response.text
            return response.json()

        def activity(self, **fields):
            body = {
                "type": "call",
                "description": "Intro call",
                "occurred_at": "2026-12-08T14:30:00",
                **fields,
            }
            response = client.post("/api/activities", json=body)
            assert response.status_code == 201, response.text
            return response.json()

        def world(self):
            """An organization with one contact and one deal."""
            org = self.org()
            contact = self.contact(org["id"])
            deal = self.deal(org["id"], contact["id"])
            return org, contact, deal

    return Maker()
