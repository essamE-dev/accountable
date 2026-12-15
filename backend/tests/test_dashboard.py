from datetime import datetime

from backend.app.core import clock
from backend.tests.conftest import FIXED_NOW


def dashboard(client):
    response = client.get("/api/dashboard")
    assert response.status_code == 200
    return response.json()


def move(client, deal_id, stage):
    response = client.patch(
        f"/api/deals/{deal_id}/move", json={"stage": stage, "before_id": None, "after_id": None}
    )
    assert response.status_code == 200


def small_dataset(make):
    org, contact, _ = make.world()  # the world deal: new, £12,500, closes 31 Jan 2027
    o, c = org["id"], contact["id"]
    deals = {
        "late": make.deal(
            o, c, name="Late", stage="proposal", value=20000, close_date="2026-12-01"
        ),
        "neg": make.deal(o, c, name="Neg", stage="negotiation", value=40000, probability=60),
        "won_dec": make.deal(
            o, c, name="Won Dec", stage="won", value=30000, close_date="2026-12-03"
        ),
        "won_mar": make.deal(
            o, c, name="Won Mar", stage="won", value=5000, close_date="2026-03-15"
        ),
        "lost_jun": make.deal(
            o, c, name="Lost Jun", stage="lost", value=8000, close_date="2026-06-10"
        ),
        "won_old": make.deal(
            o, c, name="Won old", stage="won", value=50000, close_date="2025-11-20"
        ),
    }
    return org, contact, deals


def test_tiles_match_hand_counted_totals(client, make):
    small_dataset(make)
    tiles = dashboard(client)["tiles"]
    assert tiles == {
        "open_value": 72500.0,  # 12,500 + 20,000 + 40,000
        "open_deals": 3,
        "late_deals": 1,
        "expected_revenue": 35250.0,  # 1,250 + 10,000 + 24,000
        "revenue_won": 35000.0,  # Dec and Mar; Nov 2025 is outside the 12 months
        "revenue_won_this_month": 30000.0,
        "deals_won": 2,
        "deals_lost": 1,
        "win_rate": 67,
    }


def test_monthly_series_has_12_months_ending_this_month(client, make):
    small_dataset(make)
    months = dashboard(client)["months"]
    assert [m["month"] for m in months] == [f"2026-{n:02d}" for n in range(1, 13)]
    by_month = {m["month"]: m for m in months}
    assert by_month["2026-12"] == {
        **by_month["2026-12"],
        "won_value": 30000.0,
        "won_count": 1,
        "lost_count": 0,
    }
    assert by_month["2026-03"]["won_value"] == 5000.0
    assert by_month["2026-06"]["lost_count"] == 1
    assert sum(m["won_count"] for m in months) == 2
    assert months[0]["label"] == "Jan"


def test_pipeline_by_stage_covers_only_open_stages(client, make):
    small_dataset(make)
    stages = dashboard(client)["pipeline_by_stage"]
    assert stages == [
        {"stage": "new", "count": 1, "value": 12500.0, "expected_value": 1250.0},
        {"stage": "qualified", "count": 0, "value": 0.0, "expected_value": 0.0},
        {"stage": "proposal", "count": 1, "value": 20000.0, "expected_value": 10000.0},
        {"stage": "negotiation", "count": 1, "value": 40000.0, "expected_value": 24000.0},
    ]


def test_funnel_counts_each_deal_up_to_the_furthest_stage_it_reached(client, make):
    org, contact, _ = make.world()  # stays at New: £12,500
    o, c = org["id"], contact["id"]
    went_far = make.deal(o, c, name="Went far", value=1000)
    for stage in ("qualified", "proposal", "negotiation", "lost"):
        move(client, went_far["id"], stage)  # lost after negotiation
    won = make.deal(o, c, name="Won", value=2000)
    for stage in ("qualified", "proposal", "negotiation", "won"):
        move(client, won["id"], stage)
    back = make.deal(o, c, name="Back", value=4000)
    for stage in ("qualified", "proposal", "qualified"):
        move(client, back["id"], stage)  # reached Proposal, now Qualified

    # Created more than 12 months ago: left out.
    clock.fix(datetime(2025, 11, 1, 9, 0))
    make.deal(o, c, name="Too old", value=99999, stage="negotiation")
    clock.fix(FIXED_NOW)

    funnel = dashboard(client)["funnel"]
    assert [step["stage"] for step in funnel] == [
        "new",
        "qualified",
        "proposal",
        "negotiation",
        "won",
    ]
    assert [step["deals"] for step in funnel] == [4, 3, 3, 2, 1]
    assert [step["value"] for step in funnel] == [19500.0, 7000.0, 7000.0, 3000.0, 2000.0]


def test_follow_ups_split_into_overdue_and_upcoming_without_done_ones(client, make):
    _, contact, deal = make.world()
    c = contact["id"]
    make.activity(contact_id=c, description="Overdue", follow_up_date="2026-12-05")
    make.activity(contact_id=c, description="Today", follow_up_date="2026-12-09")
    make.activity(deal_id=deal["id"], description="In 14 days", follow_up_date="2026-12-23")
    make.activity(contact_id=c, description="In 15 days", follow_up_date="2026-12-24")
    done = make.activity(contact_id=c, description="Done", follow_up_date="2026-12-06")
    client.patch(f"/api/activities/{done['id']}/follow-up", json={"done": True})
    make.activity(contact_id=c, description="No follow-up")

    follow_ups = dashboard(client)["follow_ups"]
    assert [f["description"] for f in follow_ups["overdue"]] == ["Overdue"]
    assert [f["description"] for f in follow_ups["upcoming"]] == ["Today", "In 14 days"]
    assert follow_ups["upcoming"][1]["deal_name"] == "Multi-site licence"


def test_recent_activity_is_the_latest_10_newest_first_with_stage_changes(client, make):
    _, contact, deal = make.world()
    for day in range(1, 13):
        make.activity(
            contact_id=contact["id"],
            description=f"Day {day}",
            occurred_at=f"2026-12-{day:02d}T08:00:00",
        )
    move(client, deal["id"], "qualified")  # happens now, 9 Dec 10:00

    recent = dashboard(client)["recent_activity"]
    assert len(recent) == 10
    assert [r["description"] for r in recent[:5]] == [
        "Day 12",
        "Day 11",
        "Day 10",
        "Moved from New to Qualified",
        "Day 9",
    ]


def test_marking_won_or_adding_a_follow_up_changes_the_response_straight_away(client, make):
    _org, contact, deal = make.world()
    before = dashboard(client)
    assert before["tiles"]["deals_won"] == 0
    move(client, deal["id"], "won")
    make.activity(contact_id=contact["id"], description="Chase", follow_up_date="2026-12-12")
    after = dashboard(client)
    assert after["tiles"]["deals_won"] == 1
    assert after["tiles"]["revenue_won_this_month"] == 12500.0
    assert after["tiles"]["open_deals"] == 0
    assert [f["description"] for f in after["follow_ups"]["upcoming"]] == ["Chase"]


def test_empty_database_gives_zeros_and_no_win_rate(client):
    data = dashboard(client)
    assert data["tiles"]["open_value"] == 0
    assert data["tiles"]["win_rate"] is None
    assert len(data["months"]) == 12
    assert data["recent_activity"] == []


def test_a_won_deal_dated_in_the_future_is_not_counted_yet(client, make):
    # Review finding 1: tiles and the monthly chart must agree.
    org, contact, _ = make.world()
    deal = make.deal(org["id"], contact["id"], stage="won", value=500, close_date="2026-12-01")
    client.put(f"/api/deals/{deal['id']}", json={**deal, "close_date": "2027-03-01"})
    dashboard = client.get("/api/dashboard").json()
    assert dashboard["tiles"]["revenue_won"] == 0
    assert dashboard["tiles"]["revenue_won_this_month"] == 0
    assert dashboard["tiles"]["deals_won"] == 0
    assert sum(m["won_value"] for m in dashboard["months"]) == 0
