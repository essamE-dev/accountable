"""Activities: create, update, delete, follow-ups, stage-change entries and timelines."""

from typing import Any

from fastapi import HTTPException
from sqlalchemy import ColumnElement, Connection, Select, delete, insert, or_, select, update

from backend.app.accounts import authors
from backend.app.core import clock
from backend.app.core.errors import not_found, require_row
from backend.app.core.tables import activities, contacts, deals
from backend.app.deals.rules import stage_change_text

from .schemas import ActivityIn

_ENTRY_COLUMNS = (
    activities.c.id,
    activities.c.type,
    activities.c.description,
    activities.c.occurred_at,
    activities.c.contact_id,
    contacts.c.name.label("contact_name"),
    activities.c.deal_id,
    deals.c.name.label("deal_name"),
    activities.c.follow_up_date,
    activities.c.follow_up_done,
    activities.c.from_stage,
    activities.c.to_stage,
    activities.c.created_at,
    activities.c.updated_at,
)


def entries_query():
    """Activities with the names of their contact, their deal and who added and changed them."""
    query = (
        select(*_ENTRY_COLUMNS)
        .select_from(activities)
        .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
        .outerjoin(deals, activities.c.deal_id == deals.c.id)
    )
    return authors.with_authors(query, activities)


def read_entries(conn: Connection, query: Select) -> list[dict[str, Any]]:
    """The rows of an entries_query, as the API sends them."""
    return [authors.to_api(row) for row in conn.execute(query).mappings()]


def timeline(
    conn: Connection, condition: ColumnElement[bool], limit: int | None = None
) -> list[dict[str, Any]]:
    """Activities matching condition, newest first."""
    query = (
        entries_query()
        .where(condition)
        .order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    )
    if limit is not None:
        query = query.limit(limit)
    return read_entries(conn, query)


def contact_timeline(conn: Connection, contact_id: int) -> list[dict[str, Any]]:
    return timeline(conn, activities.c.contact_id == contact_id)


def deal_timeline(conn: Connection, deal_id: int) -> list[dict[str, Any]]:
    return timeline(conn, activities.c.deal_id == deal_id)


def organization_timeline(conn: Connection, organization_id: int) -> list[dict[str, Any]]:
    """One timeline across the organization's contacts and deals, with no duplicates."""
    org_contacts = select(contacts.c.id).where(contacts.c.organization_id == organization_id)
    org_deals = select(deals.c.id).where(deals.c.organization_id == organization_id)
    return timeline(
        conn, or_(activities.c.contact_id.in_(org_contacts), activities.c.deal_id.in_(org_deals))
    )


def get_entry(conn: Connection, activity_id: int) -> dict[str, Any]:
    entries = read_entries(conn, entries_query().where(activities.c.id == activity_id))
    if not entries:
        raise not_found("Activity")
    return entries[0]


def _refuse_stage_change(entry: dict[str, Any]) -> None:
    if entry["type"] == "stage_change":
        raise HTTPException(
            status_code=400, detail="Stage changes are added automatically and can't be changed"
        )


def _check_links(conn: Connection, data: ActivityIn) -> None:
    if data.contact_id is not None:
        require_row(conn, contacts, data.contact_id, "contact_id")
    if data.deal_id is not None:
        require_row(conn, deals, data.deal_id, "deal_id")


def create_activity(conn: Connection, data: ActivityIn, person_id: str) -> dict[str, Any]:
    _check_links(conn, data)
    new_id = conn.execute(
        insert(activities)
        .values(
            **data.model_dump(), follow_up_done=False, created_by=person_id, updated_by=person_id
        )
        .returning(activities.c.id)
    ).scalar_one()
    return get_entry(conn, new_id)


def update_activity(
    conn: Connection, activity_id: int, data: ActivityIn, person_id: str
) -> dict[str, Any]:
    _refuse_stage_change(get_entry(conn, activity_id))
    _check_links(conn, data)
    conn.execute(
        update(activities)
        .where(activities.c.id == activity_id)
        .values(**data.model_dump(), updated_by=person_id)
    )
    return get_entry(conn, activity_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    _refuse_stage_change(get_entry(conn, activity_id))
    conn.execute(delete(activities).where(activities.c.id == activity_id))


def set_follow_up_done(
    conn: Connection, activity_id: int, done: bool, person_id: str
) -> dict[str, Any]:
    entry = get_entry(conn, activity_id)
    _refuse_stage_change(entry)
    conn.execute(
        update(activities)
        .where(activities.c.id == activity_id)
        .values(follow_up_done=done, updated_by=person_id)
    )
    return get_entry(conn, activity_id)


def add_stage_change(
    conn: Connection, deal_id: int, from_stage: str, to_stage: str, person_id: str
) -> None:
    """Every stage change adds an entry on the deal, dated now, by whoever made it."""
    conn.execute(
        insert(activities).values(
            type="stage_change",
            description=stage_change_text(from_stage, to_stage),
            occurred_at=clock.now(),
            deal_id=deal_id,
            contact_id=None,
            from_stage=from_stage,
            to_stage=to_stage,
            follow_up_done=False,
            created_by=person_id,
            updated_by=person_id,
        )
    )
