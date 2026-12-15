import itertools
import runpy
from collections import Counter
from datetime import date, datetime, time

import pytest
from sqlalchemy import func, insert, select

from backend.app.core import db, tables
from backend.app.core.config import db_path
from backend.app.deals.rules import STAGES
from backend.app.seed.names import TEAMMATES
from backend.app.seed.run import reset_to_sample_data
from backend.tests.conftest import MAYA

TODAY = date(2026, 12, 9)
TILES = {
    "open_value": 897000.0,
    "open_deals": 18,
    "late_deals": 3,
    "expected_revenue": 334125.0,
    "revenue_won": 973500.0,
    "revenue_won_this_month": 34000.0,
    "deals_won": 17,
    "deals_lost": 8,
    "win_rate": 68,
}


def snapshot():
    """Every row of every table, in id order."""
    with db.get_engine().connect() as conn:
        return {
            table.name: [
                dict(row) for row in conn.execute(select(table).order_by(table.c.id)).mappings()
            ]
            for table in tables.ALL_TABLES
        }


def test_counts_match_the_spec():
    reset_to_sample_data()
    data = snapshot()
    assert len(data["organizations"]) == 15
    assert len(data["contacts"]) == 40
    assert len(data["deals"]) == 43
    user_activities = [a for a in data["activities"] if a["type"] != "stage_change"]
    assert len(user_activities) == 80

    stages = Counter(d["stage"] for d in data["deals"])
    assert sum(stages[s] for s in ("new", "qualified", "proposal", "negotiation")) == 18
    assert stages["won"] + stages["lost"] == 25
    assert stages["won"] == 17 and stages["lost"] == 8
    assert len({o["industry"] for o in data["organizations"]}) >= 6


def test_mix_covers_every_status_stage_month_and_follow_up_kind():
    reset_to_sample_data()
    data = snapshot()
    assert Counter(c["status"] for c in data["contacts"]) == {
        "lead": 15,
        "qualified": 10,
        "customer": 15,
    }
    stages = Counter(d["stage"] for d in data["deals"])
    assert set(stages) == set(STAGES)
    for stage in ("new", "qualified", "proposal", "negotiation"):
        assert 3 <= stages[stage] <= 5

    late = [
        d for d in data["deals"] if d["stage"] not in ("won", "lost") and d["close_date"] < TODAY
    ]
    assert len(late) >= 3

    closed_months = {
        (d["close_date"].year, d["close_date"].month)
        for d in data["deals"]
        if d["stage"] in ("won", "lost")
    }
    last_12 = {
        ((TODAY.year * 12 + TODAY.month - 1 - i) // 12, (TODAY.month - 1 - i) % 12 + 1)
        for i in range(12)
    }
    assert last_12 <= closed_months
    assert all(d["close_date"] <= TODAY for d in data["deals"] if d["stage"] in ("won", "lost"))

    values = [d["value_pence"] for d in data["deals"]]
    assert min(values) >= 200_000 and max(values) <= 12_000_000

    follow_ups = [a for a in data["activities"] if a["follow_up_date"] and not a["follow_up_done"]]
    overdue = [a for a in follow_ups if a["follow_up_date"] < TODAY]
    upcoming = [a for a in follow_ups if TODAY <= a["follow_up_date"] <= date(2026, 12, 23)]
    assert len(overdue) == 4
    assert len(upcoming) == 8

    user = [a for a in data["activities"] if a["type"] != "stage_change"]
    assert {a["type"] for a in user} == {"note", "call", "email"}
    assert any(a["contact_id"] and not a["deal_id"] for a in user)
    assert any(a["deal_id"] and not a["contact_id"] for a in user)
    assert any(a["deal_id"] and a["contact_id"] for a in user)
    # The seed knows only the date it runs on, so nothing is dated today: an
    # entry at 14:00 today would be in the future when seeding at 9:00.
    assert all(a["occurred_at"].date() < TODAY for a in data["activities"])


def test_every_deal_history_is_in_stage_order_and_ends_at_its_current_stage():
    reset_to_sample_data()
    data = snapshot()
    changes = [a for a in data["activities"] if a["type"] == "stage_change"]
    for deal in data["deals"]:
        history = sorted(
            (a for a in changes if a["deal_id"] == deal["id"]),
            key=lambda a: (a["occurred_at"], a["id"]),
        )
        if deal["stage"] == "new":
            assert history == []
            continue
        assert history, deal["name"]
        assert history[0]["from_stage"] == "new"
        assert history[-1]["to_stage"] == deal["stage"]
        for earlier, later in itertools.pairwise(history):
            assert earlier["to_stage"] == later["from_stage"]
            assert earlier["occurred_at"] <= later["occurred_at"]
        reached = [h["to_stage"] for h in history]
        open_part = [s for s in reached if s != "lost"]
        assert open_part == sorted(open_part, key=STAGES.index)
        assert all(h["contact_id"] is None for h in history)
        assert history[0]["occurred_at"] >= deal["created_at"]


def test_seeding_twice_on_the_same_day_gives_the_same_data():
    reset_to_sample_data()
    first = snapshot()
    reset_to_sample_data()
    assert snapshot() == first


def test_reset_brings_back_exactly_the_sample_data_without_deleting_the_file():
    reset_to_sample_data()
    original = snapshot()
    inode = db_path().stat().st_ino
    with db.get_engine().begin() as conn:
        conn.execute(insert(tables.organizations).values(name="Extra Ltd"))
        conn.execute(tables.deals.delete().where(tables.deals.c.id == 1))
        assert (
            conn.execute(select(func.count()).select_from(tables.organizations)).scalar_one() == 16
        )

    reset_to_sample_data()
    assert snapshot() == original
    assert db_path().stat().st_ino == inode


def test_new_database_is_seeded_on_first_start(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    from backend.app.main import create_app

    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "brand-new.db"))
    db.dispose_engine()
    with TestClient(create_app(), headers=MAYA) as client:
        assert len(client.get("/api/organizations").json()) == 15


def test_no_seeded_activity_is_dated_on_the_day_the_seed_runs():
    # Checked over two months of run dates, since only some dates put a close on "today".
    from datetime import timedelta

    from backend.app.seed.run import build

    for offset in range(60):
        today = date(2026, 11, 1) + timedelta(days=offset)
        sample = build(today)
        late = [a["description"] for a in sample.activities if a["occurred_at"].date() >= today]
        assert late == [], f"{today}: {late}"


def test_three_teammates_added_and_last_changed_every_record():
    reset_to_sample_data()
    data = snapshot()
    team = {teammate["id"] for teammate in TEAMMATES}
    assert len(team) == 3
    assert {person["id"] for person in data["people"]} == team
    assert all(person["email"].endswith("@example.com") for person in data["people"])
    for name in ("organizations", "contacts", "deals", "activities"):
        assert {row["created_by"] for row in data[name]} == team, name
        assert {row["updated_by"] for row in data[name]} == team, name
        assert any(row["created_by"] != row["updated_by"] for row in data[name]), name


def test_no_sample_record_is_changed_before_it_was_added_or_after_yesterday():
    reset_to_sample_data()
    data = snapshot()
    for name in ("organizations", "contacts", "deals", "activities"):
        for row in data[name]:
            assert row["created_at"] <= row["updated_at"], (name, row["id"])
            assert row["updated_at"] < datetime.combine(TODAY, time()), (name, row["id"])


def test_a_stage_change_in_the_sample_data_was_never_changed():
    reset_to_sample_data()
    changes = [a for a in snapshot()["activities"] if a["type"] == "stage_change"]
    assert all(a["created_by"] == a["updated_by"] for a in changes)
    assert all(a["created_at"] == a["updated_at"] for a in changes)


def test_the_dashboard_figures_are_the_same_as_before_the_sample_had_authors(client):
    """Copied from the dashboard before this change. A different random sequence would move them."""
    reset_to_sample_data()
    assert client.get("/api/dashboard").json()["tiles"] == TILES


def test_the_seed_command_refuses_to_run_outside_local_mode(monkeypatch):
    """It would delete the whole team's work (spec C18)."""
    reset_to_sample_data()
    before = snapshot()
    monkeypatch.delenv("ACCOUNTABLE_MODE")
    with pytest.raises(SystemExit, match="local"):
        runpy.run_module("backend.app.seed", run_name="__main__")
    monkeypatch.setenv("ACCOUNTABLE_MODE", "local")
    assert snapshot() == before


def test_the_seed_command_resets_the_local_database(capsys):
    runpy.run_module("backend.app.seed", run_name="__main__")
    assert "15 organizations" in capsys.readouterr().out
