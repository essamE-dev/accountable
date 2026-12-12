from sqlalchemy import select

from backend.app.core import db, tables


def activity_rows():
    with db.get_engine().connect() as conn:
        rows = (
            conn.execute(select(tables.activities).order_by(tables.activities.c.id))
            .mappings()
            .all()
        )
    return {row["description"]: dict(row) for row in rows}


def test_deleting_an_organization_keeps_its_contacts_and_deals(client, make):
    org, contact, deal = make.world()
    make.activity(contact_id=contact["id"], description="kept")
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/contacts/{contact['id']}").json()["organization_id"] is None
    assert client.get(f"/api/deals/{deal['id']}").json()["organization_id"] is None
    assert "kept" in activity_rows()


def test_deleting_a_contact_keeps_deals_and_shared_activities(client, make):
    _, contact, deal = make.world()
    make.activity(contact_id=contact["id"], description="contact only")
    make.activity(contact_id=contact["id"], deal_id=deal["id"], description="shared")
    assert client.delete(f"/api/contacts/{contact['id']}").status_code == 204

    assert client.get(f"/api/deals/{deal['id']}").json()["contact_id"] is None
    rows = activity_rows()
    assert "contact only" not in rows
    assert rows["shared"]["contact_id"] is None
    assert rows["shared"]["deal_id"] == deal["id"]


def test_deleting_a_deal_removes_stage_changes_and_deal_only_activities(client, make):
    _, contact, deal = make.world()
    client.patch(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "qualified", "before_id": None, "after_id": None},
    )
    make.activity(deal_id=deal["id"], description="deal only")
    make.activity(contact_id=contact["id"], deal_id=deal["id"], description="shared")
    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204

    rows = activity_rows()
    assert set(rows) == {"shared"}
    assert rows["shared"]["deal_id"] is None
    assert rows["shared"]["contact_id"] == contact["id"]


def test_delete_impact_matches_what_the_delete_does(client, make):
    org, contact, deal = make.world()
    make.contact(org["id"], name="Sam", email="sam@acme.com")
    client.patch(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "qualified", "before_id": None, "after_id": None},
    )
    client.patch(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "proposal", "before_id": None, "after_id": None},
    )
    make.activity(contact_id=contact["id"], description="contact only")
    make.activity(deal_id=deal["id"], description="deal only")
    make.activity(contact_id=contact["id"], deal_id=deal["id"], description="shared")

    assert client.get(f"/api/organizations/{org['id']}/delete-impact").json() == {
        "contacts": 2,
        "deals": 1,
    }
    assert client.get(f"/api/contacts/{contact['id']}/delete-impact").json() == {
        "deals": 1,
        "activities_deleted": 1,
        "activities_kept": 1,
    }
    assert client.get(f"/api/deals/{deal['id']}/delete-impact").json() == {
        "stage_changes": 2,
        "activities_deleted": 1,
        "activities_kept": 1,
    }

    before = len(activity_rows())
    client.delete(f"/api/deals/{deal['id']}")
    assert len(activity_rows()) == before - 2 - 1

    before = len(activity_rows())
    impact = client.get(f"/api/contacts/{contact['id']}/delete-impact").json()
    assert impact == {"deals": 0, "activities_deleted": 2, "activities_kept": 0}
    client.delete(f"/api/contacts/{contact['id']}")
    assert len(activity_rows()) == before - 2


def test_delete_impact_for_a_missing_record_is_404(client):
    assert client.get("/api/deals/999/delete-impact").status_code == 404
    assert client.delete("/api/deals/999").status_code == 404


def test_failed_delete_changes_nothing(make, monkeypatch):
    from fastapi.testclient import TestClient

    from backend.app.contacts import service
    from backend.app.main import app

    _, contact, deal = make.world()
    make.activity(contact_id=contact["id"], description="contact only")
    make.activity(contact_id=contact["id"], deal_id=deal["id"], description="shared")

    def broken(*_args, **_kwargs):
        raise RuntimeError("disk full")

    monkeypatch.setattr(service, "_delete_contact_row", broken)
    with TestClient(app, raise_server_exceptions=False) as failing:
        assert failing.delete(f"/api/contacts/{contact['id']}").status_code == 500

    rows = activity_rows()
    assert "contact only" in rows
    assert rows["shared"]["contact_id"] == contact["id"]
