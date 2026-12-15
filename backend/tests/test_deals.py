def test_create_read_update_delete_deal(client, make):
    org = make.org()
    contact = make.contact(org["id"])
    created = client.post(
        "/api/deals",
        json={
            "name": "Multi-site licence",
            "organization_id": org["id"],
            "contact_id": contact["id"],
            "stage": "proposal",
            "value": 12500.55,
            "close_date": "2027-01-31",
        },
    )
    assert created.status_code == 201
    deal = created.json()
    assert deal["probability"] == 50
    assert deal["value"] == 12500.55
    assert deal["expected_value"] == 6250.28

    page = client.get(f"/api/deals/{deal['id']}").json()
    assert page["organization_name"] == "Acme Ltd"
    assert page["contact_name"] == "Dana Whitfield"
    assert page["timeline"] == []

    body = {**deal, "name": "Multi-site licence v2", "value": 99.99, "probability": 40}
    assert client.put(f"/api/deals/{deal['id']}", json=body).status_code == 200
    again = client.get(f"/api/deals/{deal['id']}").json()
    assert again["name"] == "Multi-site licence v2"
    assert again["value"] == 99.99
    assert again["probability"] == 40

    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404


def test_money_is_stored_as_pence(client, make):
    from sqlalchemy import select

    from backend.app.core import db, tables

    org, contact, _ = make.world()
    deal = make.deal(org["id"], contact["id"], value=0.1 + 0.2)
    with db.get_engine().connect() as conn:
        pence = conn.execute(
            select(tables.deals.c.value_pence).where(tables.deals.c.id == deal["id"])
        ).scalar_one()
    assert pence == 30
    assert deal["value"] == 0.3


def test_deal_list_includes_names_and_is_late(client, make):
    org, contact, _ = make.world()
    make.deal(org["id"], contact["id"], name="Late one", stage="proposal", close_date="2026-12-08")
    make.deal(org["id"], contact["id"], name="Due today", stage="proposal", close_date="2026-12-09")
    make.deal(org["id"], contact["id"], name="Old win", stage="won", close_date="2026-06-01")

    rows = {d["name"]: d for d in client.get("/api/deals").json()}
    assert rows["Late one"]["is_late"] is True
    assert rows["Due today"]["is_late"] is False
    assert rows["Old win"]["is_late"] is False
    assert rows["Late one"]["organization_name"] == "Acme Ltd"
    assert rows["Late one"]["contact_name"] == "Dana Whitfield"


def test_deal_timeline_is_newest_first_and_includes_stage_changes(client, make):
    _, _, deal = make.world()
    make.activity(
        deal_id=deal["id"], description="Old note", type="note", occurred_at="2026-11-01T09:00:00"
    )
    client.patch(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "proposal", "before_id": None, "after_id": None},
    )

    timeline = client.get(f"/api/deals/{deal['id']}").json()["timeline"]
    assert [e["type"] for e in timeline] == ["stage_change", "note"]
    assert timeline[0]["description"] == "Moved from New to Proposal"
    assert timeline[0]["from_stage"] == "new" and timeline[0]["to_stage"] == "proposal"
