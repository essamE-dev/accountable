"""Builds the sample data relative to today, with a fixed random seed (spec section 7)."""

import itertools
import random
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta
from typing import Any

from sqlalchemy import Connection, delete, insert

from backend.app.core import clock, config, db, tables
from backend.app.core.migrate import migrate
from backend.app.deals.rules import DEFAULT_PROBABILITY, OPEN_STAGES, stage_change_text

from . import names

RANDOM_SEED = 20261209
# Authors have their own sequence, so adding them didn't move any of the other sample data.
AUTHOR_SEED = 20261215
OPEN_COUNTS = {"new": 5, "qualified": 5, "proposal": 4, "negotiation": 4}
WON_COUNT, LOST_COUNT = 17, 8
STATUSES = ["lead"] * 15 + ["qualified"] * 10 + ["customer"] * 15
USER_ACTIVITIES = 80
CHANGED_LATER = 0.4  # the share of records edited since they were added
UPCOMING_FOLLOW_UPS, OVERDUE_FOLLOW_UPS = 8, 4


def _at(day: date, hour: int, minute: int = 0) -> datetime:
    return datetime.combine(day, time(hour, minute))


def _months_back(today: date, months: int) -> date:
    """First day of the month `months` before this one."""
    index = today.year * 12 + today.month - 1 - months
    return date(index // 12, index % 12 + 1, 1)


def _random_day_in_month(rng: random.Random, first: date, today: date) -> date:
    next_month = _months_back(first, -1)
    last = min(next_month - timedelta(days=1), today)
    return first + timedelta(days=rng.randint(0, (last - first).days))


@dataclass
class SampleData:
    people: list[dict[str, Any]] = field(default_factory=list)
    organizations: list[dict[str, Any]] = field(default_factory=list)
    contacts: list[dict[str, Any]] = field(default_factory=list)
    deals: list[dict[str, Any]] = field(default_factory=list)
    activities: list[dict[str, Any]] = field(default_factory=list)


def build(today: date) -> SampleData:
    rng = random.Random(RANDOM_SEED)
    data = SampleData()
    window_start = _months_back(today, 11)
    year_ago = today - timedelta(days=364)

    for i, (name, industry, website) in enumerate(names.ORGANIZATIONS, start=1):
        created = _at(year_ago - timedelta(days=rng.randint(10, 200)), 9)
        data.organizations.append(
            {
                "id": i,
                "name": name,
                "industry": industry,
                "website": f"https://{website}",
                "notes": names.ORGANIZATION_NOTES[i % len(names.ORGANIZATION_NOTES)],
                "created_at": created,
                "updated_at": created,
            }
        )

    statuses = STATUSES[:]
    rng.shuffle(statuses)
    for i, status in enumerate(statuses, start=1):
        # Every organization gets at least two contacts; the rest are spread at random.
        org_id = (i - 1) % 15 + 1 if i <= 30 else rng.randint(1, 15)
        first, last = names.FIRST_NAMES[i - 1], names.LAST_NAMES[i - 1]
        domain = names.ORGANIZATIONS[org_id - 1][2]
        created = _at(year_ago + timedelta(days=rng.randint(0, 120)), 10)
        data.contacts.append(
            {
                "id": i,
                "name": f"{first} {last}",
                "email": f"{first.lower()}.{last.lower()}@{domain}",
                "phone": f"555 01{i:02d}",
                "job_title": rng.choice(names.JOB_TITLES),
                "organization_id": org_id,
                "status": status,
                "created_at": created,
                "updated_at": created,
            }
        )
    contacts_by_org: dict[int, list[int]] = {}
    for contact in data.contacts:
        contacts_by_org.setdefault(contact["organization_id"], []).append(contact["id"])

    # Stages for all 43 deals: open ones first, then closed ones spread across the 12 months.
    plan: list[tuple[str, date]] = []
    late_slots = {("new", 4), ("qualified", 3), ("proposal", 1)}
    for stage, count in OPEN_COUNTS.items():
        for slot in range(count):
            if (stage, slot) in late_slots:
                close = today - timedelta(days=rng.randint(2, 20))
            else:
                close = today + timedelta(days=rng.randint(6, 110))
            plan.append((stage, close))
    closed_stages = ["won"] * WON_COUNT + ["lost"] * LOST_COUNT
    rng.shuffle(closed_stages)
    months = list(range(12)) + [rng.randint(0, 11) for _ in range(len(closed_stages) - 12)]
    for stage, months_back in zip(closed_stages, months, strict=True):
        plan.append((stage, _random_day_in_month(rng, _months_back(today, months_back), today)))

    deal_names = names.DEAL_NAMES[:]
    rng.shuffle(deal_names)
    position_in = {stage: 0 for stage in DEFAULT_PROBABILITY}
    for i, (stage, close) in enumerate(plan, start=1):
        org_id = rng.randint(1, 15)
        position_in[stage] += 1
        if stage in OPEN_STAGES:
            created_day = today - timedelta(days=rng.randint(20, 150))
        else:
            created_day = max(close - timedelta(days=rng.randint(20, 80)), window_start)
        created = _at(created_day, 9, 30)
        data.deals.append(
            {
                "id": i,
                "name": deal_names[i - 1],
                "organization_id": org_id,
                "contact_id": rng.choice(contacts_by_org[org_id]),
                "stage": stage,
                "value_pence": rng.randrange(2_000, 120_001, 500) * 100,
                "probability": DEFAULT_PROBABILITY[stage],
                "close_date": close,
                "position": float(position_in[stage]),
                "created_at": created,
                "updated_at": created,
            }
        )
        data.activities.extend(_stage_history(rng, data.deals[-1], today))

    _add_user_activities(rng, data, today)
    for i, activity in enumerate(data.activities, start=1):
        activity["id"] = i
    _add_people(data, today)
    return data


def _add_people(data: SampleData, today: date) -> None:
    """Three teammates, who between them added and last changed every record (spec SD-4)."""
    rng = random.Random(AUTHOR_SEED)
    joined = min(organization["created_at"] for organization in data.organizations)
    data.people = [
        {**teammate, "created_at": joined, "updated_at": joined} for teammate in names.TEAMMATES
    ]
    team = [teammate["id"] for teammate in names.TEAMMATES]
    latest = _at(today - timedelta(days=1), 18)
    for record in (*data.organizations, *data.contacts, *data.deals, *data.activities):
        record["created_by"] = record["updated_by"] = rng.choice(team)
        # Nobody can change a stage-change entry, so it stays as it was added.
        if record.get("type") != "stage_change" and rng.random() < CHANGED_LATER:
            record["updated_by"] = rng.choice(team)
            record["updated_at"] += (latest - record["created_at"]) * rng.random()
            record["updated_at"] = record["updated_at"].replace(second=0, microsecond=0)


def _stage_history(rng: random.Random, deal: dict[str, Any], today: date) -> list[dict[str, Any]]:
    """Stage changes from New up to the deal's stage, in order, between creation and close."""
    stage = deal["stage"]
    if stage == "won":
        path = ["new", "qualified", "proposal", "negotiation", "won"]
    elif stage == "lost":
        path = list(OPEN_STAGES[: rng.randint(1, 4)]) + ["lost"]
    else:
        path = list(OPEN_STAGES[: OPEN_STAGES.index(stage) + 1])
    steps = list(itertools.pairwise(path))
    if not steps:
        return []
    start = deal["created_at"].date()
    end = (
        deal["close_date"]
        if stage in ("won", "lost")
        else min(today, deal["close_date"]) - timedelta(days=1)
    )
    end = max(end, start + timedelta(days=len(steps)))
    # Nothing is dated today: the seed knows only the date, and "today at 14:20"
    # would be in the future when it runs in the morning.
    latest = today - timedelta(days=1)
    end = min(end, latest)
    span = max((end - start).days, len(steps))
    entries = []
    for n, (from_stage, to_stage) in enumerate(steps, start=1):
        day = min(start + timedelta(days=round(span * n / len(steps))), latest)
        entries.append(
            {
                "type": "stage_change",
                "description": stage_change_text(from_stage, to_stage),
                "occurred_at": _at(day, 9 + n, 5 * n),
                "contact_id": None,
                "deal_id": deal["id"],
                "follow_up_date": None,
                "follow_up_done": False,
                "from_stage": from_stage,
                "to_stage": to_stage,
                "created_at": _at(day, 9 + n, 5 * n),
                "updated_at": _at(day, 9 + n, 5 * n),
            }
        )
    return entries


def _add_user_activities(rng: random.Random, data: SampleData, today: date) -> None:
    texts = {"call": names.CALLS, "email": names.EMAILS, "note": names.NOTES}
    follow_up_texts = names.FOLLOW_UPS[:]
    rng.shuffle(follow_up_texts)
    for n in range(USER_ACTIVITIES):
        kind = ("contact", "deal", "both")[n % 3]
        deal = rng.choice(data.deals)
        contact_id = deal["contact_id"] if kind != "contact" else rng.choice(data.contacts)["id"]
        activity_type = rng.choice(("call", "email", "note"))
        follow_up = None
        description = rng.choice(texts[activity_type])
        if n < UPCOMING_FOLLOW_UPS:
            follow_up = today + timedelta(days=1 + n * 13 // UPCOMING_FOLLOW_UPS)
            day = today - timedelta(days=rng.randint(1, 6))
            description = follow_up_texts[n]
        elif n < UPCOMING_FOLLOW_UPS + OVERDUE_FOLLOW_UPS:
            follow_up = today - timedelta(days=rng.randint(1, 8))
            day = follow_up - timedelta(days=rng.randint(3, 10))
            description = follow_up_texts[n]
        else:
            day = today - timedelta(days=rng.randint(1, 360))
        occurred = _at(day, rng.randint(8, 17), rng.choice((0, 15, 30, 45)))
        data.activities.append(
            {
                "type": activity_type,
                "description": description,
                "occurred_at": occurred,
                "contact_id": contact_id if kind in ("contact", "both") else None,
                "deal_id": deal["id"] if kind in ("deal", "both") else None,
                "follow_up_date": follow_up,
                "follow_up_done": False,
                "from_stage": None,
                "to_stage": None,
                "created_at": occurred,
                "updated_at": occurred,
            }
        )


def load(conn: Connection, data: SampleData) -> None:
    """Empty the tables and fill them with data, inside the caller's transaction."""
    for table in reversed(tables.ALL_TABLES):
        conn.execute(delete(table))
    for table, rows in (
        (tables.people, data.people),
        (tables.organizations, data.organizations),
        (tables.contacts, data.contacts),
        (tables.deals, data.deals),
        (tables.activities, data.activities),
    ):
        conn.execute(insert(table), rows)
    db.move_id_counters_on(conn, tables.RECORD_TABLES)


def reset_to_sample_data() -> SampleData:
    """Bring the local tables up to date, then empty and refill them, without deleting the file."""
    if not config.is_local():
        # On Supabase this would delete the whole team's work (spec C18).
        raise config.SettingsError("The sample data reset only works in local mode: npm run seed")
    migrate()
    with db.get_engine().begin() as conn:
        return fill_with_sample_data(conn)


def fill_with_sample_data(conn: Connection) -> SampleData:
    data = build(clock.today())
    load(conn, data)
    return data
