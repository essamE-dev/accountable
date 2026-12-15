from collections.abc import Iterator
from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from backend.app.core import clock, db
from backend.app.core.migrate import migrate

FIXED_NOW = datetime(2026, 12, 9, 10, 0, 0)


@pytest.fixture(autouse=True)
def fresh_database(tmp_path, monkeypatch) -> Iterator[None]:
    """A fresh temporary database and a fixed date (9 Dec 2026) for each test."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    db.dispose_engine()
    migrate()
    clock.fix(FIXED_NOW)
    yield
    clock.fix(None)
    db.dispose_engine()


@pytest.fixture
def client() -> Iterator[TestClient]:
    from backend.app.main import app

    with TestClient(app) as test_client:
        yield test_client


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
