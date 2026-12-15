"""Who added and who last changed each record (spec BR-17, DM-7, API-14)."""

import time
from datetime import datetime, timedelta

import pytest
from sqlalchemy import insert, select, update

from backend.app.core import clock, db, tables
from backend.tests.conftest import DANIEL, FIXED_NOW, REBECCA

NOW = FIXED_NOW.isoformat()
LATER = (FIXED_NOW + timedelta(days=1)).isoformat()


@pytest.fixture
def world(make):
    """Maya adds one of each record. Anything after this happens a day later."""
    org, contact, deal = make.world()
    activity = make.activity(
        contact_id=contact["id"], deal_id=deal["id"], follow_up_date="2026-12-12"
    )
    clock.fix(FIXED_NOW + timedelta(days=1))
    return {"organizations": org, "contacts": contact, "deals": deal, "activities": activity}


def added(record):
    return record["created_by"], record["created_at"]


def changed(record):
    return record["updated_by"], record["updated_at"]


def row(table, record_id):
    with db.get_engine().connect() as conn:
        return dict(conn.execute(select(table).where(table.c.id == record_id)).mappings().one())


def reload(client, kind, record_id):
    """The record as its own page, or a timeline, shows it."""
    if kind == "activities":
        entries = client.get("/api/dashboard").json()["recent_activity"]
        return next(entry for entry in entries if entry["id"] == record_id)
    return client.get(f"/api/{kind}/{record_id}").json()


KINDS = ("organizations", "contacts", "deals", "activities")


@pytest.mark.parametrize("kind", KINDS)
def test_adding_a_record_names_who_added_it(client, world, kind):
    for record in (world[kind], reload(client, kind, world[kind]["id"])):
        assert added(record) == ("Maya Torres", NOW)
        assert changed(record) == ("Maya Torres", NOW)


@pytest.mark.parametrize("kind", KINDS)
def test_editing_a_record_names_who_changed_it_and_keeps_who_added_it(client, world, kind):
    record = world[kind]
    reply = client.put(f"/api/{kind}/{record['id']}", json=record, headers=DANIEL)
    assert reply.status_code == 200
    for edited in (reply.json(), reload(client, kind, record["id"])):
        assert added(edited) == ("Maya Torres", NOW)
        assert changed(edited) == ("Daniel Osei", LATER)


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
def test_the_lists_give_the_names_too(client, world, kind):
    [record] = client.get(f"/api/{kind}").json()
    assert (record["created_by"], record["updated_by"]) == ("Maya Torres", "Maya Torres")


@pytest.mark.parametrize("stage", ["new", "qualified"])
def test_moving_a_card_is_a_change(client, world, stage):
    address = f"/api/deals/{world['deals']['id']}/move"
    moved = client.patch(address, json={"stage": stage}, headers=DANIEL).json()
    assert added(moved) == ("Maya Torres", NOW)
    assert changed(moved) == ("Daniel Osei", LATER)


def test_a_stage_change_belongs_to_whoever_made_it(client, world):
    deal = world["deals"]
    client.patch(f"/api/deals/{deal['id']}/move", json={"stage": "qualified"}, headers=DANIEL)
    body = {**deal, "stage": "proposal"}
    client.put(f"/api/deals/{deal['id']}", json=body, headers=REBECCA)
    timeline = client.get(f"/api/deals/{deal['id']}").json()["timeline"]
    entries = {e["to_stage"]: e for e in timeline if e["type"] == "stage_change"}
    assert added(entries["qualified"]) == changed(entries["qualified"]) == ("Daniel Osei", LATER)
    assert entries["proposal"]["created_by"] == "Rebecca Lindqvist"


@pytest.mark.parametrize("done", [True, False])
def test_ticking_a_follow_up_is_a_change(client, world, done):
    address = f"/api/activities/{world['activities']['id']}/follow-up"
    ticked = client.patch(address, json={"done": done}, headers=DANIEL).json()
    assert added(ticked) == ("Maya Torres", NOW)
    assert changed(ticked) == ("Daniel Osei", LATER)


def test_follow_ups_on_the_dashboard_give_the_names(client, world):
    [entry] = client.get("/api/dashboard").json()["follow_ups"]["upcoming"]
    assert added(entry) == changed(entry) == ("Maya Torres", NOW)


def test_renumbering_a_column_changes_only_the_moved_card(client, make, world):
    org, contact = world["organizations"]["id"], world["contacts"]["id"]
    clock.fix(FIXED_NOW)
    low, high, moving = (make.deal(org, contact, stage="proposal")["id"] for _ in range(3))
    with db.get_engine().begin() as conn:
        for deal_id, position in ((high, 1.0), (low, 1.0000001)):  # no room left between them
            conn.execute(
                update(tables.deals)
                .where(tables.deals.c.id == deal_id)
                .values(position=position, updated_at=tables.deals.c.updated_at)
            )
    clock.fix(FIXED_NOW + timedelta(days=1))
    client.patch(
        f"/api/deals/{moving}/move",
        json={"stage": "proposal", "before_id": high, "after_id": low},
        headers=DANIEL,
    )
    deals = {deal["id"]: deal for deal in client.get("/api/deals").json()}
    assert deals[low]["position"] == 2.0  # so the column was renumbered
    for untouched in (low, high):
        assert changed(deals[untouched]) == ("Maya Torres", NOW)
    assert changed(deals[moving]) == ("Daniel Osei", LATER)


@pytest.mark.parametrize(
    "deleted,kept",
    [
        ("organizations", ("contacts", "deals")),
        ("contacts", ("deals", "activities")),
        ("deals", ("activities",)),
    ],
)
def test_losing_a_link_is_not_a_change(client, world, deleted, kept):
    address = f"/api/{deleted}/{world[deleted]['id']}"
    assert client.delete(address, headers=DANIEL).status_code == 204
    link = {"organizations": "organization_id", "contacts": "contact_id", "deals": "deal_id"}
    for kind in kept:
        record = reload(client, kind, world[kind]["id"])
        assert record[link[deleted]] is None
        assert changed(record) == ("Maya Torres", NOW)


def test_records_from_before_sign_in_give_null(client):
    """Their next change is recorded, and who added them stays unknown (C15)."""
    with db.get_engine().begin() as conn:
        conn.execute(insert(tables.organizations).values(name="Old Ltd"))
    [old] = client.get("/api/organizations").json()
    assert (old["created_by"], old["updated_by"]) == (None, None)
    edited = client.put(f"/api/organizations/{old['id']}", json=old).json()
    assert (edited["created_by"], edited["updated_by"]) == (None, "Maya Torres")


def test_the_database_keeps_ids_and_not_names(client, world):
    stored = row(tables.organizations, world["organizations"]["id"])
    assert stored["created_by"] == stored["updated_by"] == "sample-maya-torres"


def test_someone_without_a_name_is_shown_by_their_email(client, world):
    with db.get_engine().begin() as conn:
        conn.execute(update(tables.people).values(name=None))
    # Maya's own next request would save her name again, so ask as somebody else.
    [org] = client.get("/api/organizations", headers=DANIEL).json()
    assert org["created_by"] == "maya.torres@example.com"


@pytest.mark.parametrize(
    "stored,shown",
    [
        (datetime(2026, 1, 15, 14, 30), "2026-01-15T14:30:00"),
        (datetime(2026, 7, 15, 14, 30), "2026-07-15T15:30:00"),
    ],
    ids=["winter", "summer"],
)
def test_times_are_sent_in_the_apps_local_time(client, make, monkeypatch, stored, shown):
    if not hasattr(time, "tzset"):
        pytest.skip("Windows can't change its time zone for one program")
    org = make.org()
    with db.get_engine().begin() as conn:
        conn.execute(update(tables.organizations).values(created_at=stored, updated_at=stored))
    with monkeypatch.context() as zone:
        zone.setenv("TZ", "Europe/London")
        time.tzset()
        page = client.get(f"/api/organizations/{org['id']}").json()
    time.tzset()
    assert (page["created_at"], page["updated_at"]) == (shown, shown)
