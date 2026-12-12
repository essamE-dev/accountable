"""Every figure on the dashboard, worked out from the tables (spec section 5, Dashboard)."""

from datetime import date, timedelta
from typing import Any

from sqlalchemy import Connection, and_, select, true

from backend.app.activities import service as activities_service
from backend.app.core import clock
from backend.app.core.tables import activities, deals
from backend.app.deals.rules import OPEN_STAGES, is_late

FUNNEL_STAGES = ("new", "qualified", "proposal", "negotiation", "won")
UPCOMING_DAYS = 14
RECENT_COUNT = 10
MONTH_LABELS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")


def _dollars(cents: float) -> float:
    return round(cents / 100, 2)


def month_starts(today: date) -> list[date]:
    """The first day of each of the last 12 months, oldest first, ending with this month."""
    index = today.year * 12 + today.month - 1
    return [date((index - back) // 12, (index - back) % 12 + 1, 1) for back in range(11, -1, -1)]


def build(conn: Connection) -> dict[str, Any]:
    today = clock.today()
    starts = month_starts(today)
    window_start = starts[0]
    all_deals = [dict(row) for row in conn.execute(select(deals)).mappings()]

    return {
        "tiles": _tiles(all_deals, today, window_start),
        "months": _months(all_deals, starts),
        "pipeline_by_stage": _pipeline_by_stage(all_deals),
        "funnel": _funnel(conn, all_deals, window_start),
        "follow_ups": _follow_ups(conn, today),
        "recent_activity": activities_service.timeline(conn, true(), limit=RECENT_COUNT),
    }


def _closed_in_window(
    all_deals: list[dict[str, Any]], stage: str, window_start: date, today: date
) -> list[dict[str, Any]]:
    """Won or lost deals closed in the 12 months up to today. A close date edited into
    the future isn't counted yet, so the tiles agree with the monthly chart."""
    return [
        d for d in all_deals if d["stage"] == stage and window_start <= d["close_date"] <= today
    ]


def _tiles(all_deals: list[dict[str, Any]], today: date, window_start: date) -> dict[str, Any]:
    open_deals = [d for d in all_deals if d["stage"] in OPEN_STAGES]
    won = _closed_in_window(all_deals, "won", window_start, today)
    lost = _closed_in_window(all_deals, "lost", window_start, today)
    this_month = date(today.year, today.month, 1)
    closed = len(won) + len(lost)
    return {
        "open_value": _dollars(sum(d["value_cents"] for d in open_deals)),
        "open_deals": len(open_deals),
        "late_deals": sum(1 for d in open_deals if is_late(d["stage"], d["close_date"], today)),
        "expected_revenue": _dollars(
            sum(round(d["value_cents"] * d["probability"] / 100) for d in open_deals)
        ),
        "revenue_won": _dollars(sum(d["value_cents"] for d in won)),
        "revenue_won_this_month": _dollars(
            sum(d["value_cents"] for d in won if d["close_date"] >= this_month)
        ),
        "deals_won": len(won),
        "deals_lost": len(lost),
        "win_rate": round(len(won) * 100 / closed) if closed else None,
    }


def _months(all_deals: list[dict[str, Any]], starts: list[date]) -> list[dict[str, Any]]:
    """Won and lost deals per month, by close date (spec concern 10)."""
    rows = []
    for start in starts:
        in_month = [
            d
            for d in all_deals
            if (d["close_date"].year, d["close_date"].month) == (start.year, start.month)
        ]
        won = [d for d in in_month if d["stage"] == "won"]
        rows.append(
            {
                "month": f"{start.year}-{start.month:02d}",
                "label": MONTH_LABELS[start.month - 1],
                "year": start.year,
                "won_value": _dollars(sum(d["value_cents"] for d in won)),
                "won_count": len(won),
                "lost_count": sum(1 for d in in_month if d["stage"] == "lost"),
            }
        )
    return rows


def _pipeline_by_stage(all_deals: list[dict[str, Any]]) -> list[dict[str, Any]]:
    rows = []
    for stage in OPEN_STAGES:
        in_stage = [d for d in all_deals if d["stage"] == stage]
        rows.append(
            {
                "stage": stage,
                "count": len(in_stage),
                "value": _dollars(sum(d["value_cents"] for d in in_stage)),
                "expected_value": _dollars(
                    sum(round(d["value_cents"] * d["probability"] / 100) for d in in_stage)
                ),
            }
        )
    return rows


def _funnel(
    conn: Connection, all_deals: list[dict[str, Any]], window_start: date
) -> list[dict[str, Any]]:
    """Each deal created in the window counts towards every stage up to the furthest it reached."""
    reached: dict[int, int] = {}
    for deal in all_deals:
        if deal["created_at"].date() >= window_start:
            reached[deal["id"]] = (
                FUNNEL_STAGES.index(deal["stage"]) if deal["stage"] in FUNNEL_STAGES else 0
            )
    history = conn.execute(
        select(activities.c.deal_id, activities.c.from_stage, activities.c.to_stage).where(
            and_(activities.c.type == "stage_change", activities.c.deal_id.is_not(None))
        )
    )
    for deal_id, from_stage, to_stage in history:
        if deal_id not in reached:
            continue
        for stage in (from_stage, to_stage):
            if stage in FUNNEL_STAGES:
                reached[deal_id] = max(reached[deal_id], FUNNEL_STAGES.index(stage))

    value_of = {d["id"]: d["value_cents"] for d in all_deals}
    steps = []
    for index, stage in enumerate(FUNNEL_STAGES):
        ids = [deal_id for deal_id, furthest in reached.items() if furthest >= index]
        steps.append(
            {"stage": stage, "deals": len(ids), "value": _dollars(sum(value_of[i] for i in ids))}
        )
    return steps


def _follow_ups(conn: Connection, today: date) -> dict[str, list[dict[str, Any]]]:
    pending = and_(activities.c.follow_up_date.is_not(None), activities.c.follow_up_done.is_(False))
    query = (
        activities_service.entries_query()
        .where(pending, activities.c.follow_up_date <= today + timedelta(days=UPCOMING_DAYS))
        .order_by(activities.c.follow_up_date, activities.c.id)
    )
    entries = [dict(row) for row in conn.execute(query).mappings()]
    return {
        "overdue": [e for e in entries if e["follow_up_date"] < today],
        "upcoming": [e for e in entries if e["follow_up_date"] >= today],
    }
