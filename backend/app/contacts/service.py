"""Contacts: list (with status filter), read, create, update, delete and delete impact."""

from typing import Any

from sqlalchemy import Connection, and_, delete, func, insert, select, update

from backend.app.accounts import authors
from backend.app.activities import service as activities_service
from backend.app.core.errors import not_found, require_row
from backend.app.core.tables import activities, contacts, deals, organizations
from backend.app.deals import service as deals_service

from .schemas import ContactIn


def _query():
    query = (
        select(*authors.columns(contacts), organizations.c.name.label("organization_name"))
        .select_from(contacts)
        .outerjoin(organizations, contacts.c.organization_id == organizations.c.id)
    )
    return authors.with_authors(query, contacts)


def list_contacts(conn: Connection, *conditions) -> list[dict[str, Any]]:
    query = _query().where(*conditions).order_by(func.lower(contacts.c.name), contacts.c.id)
    return [authors.to_api(row) for row in conn.execute(query).mappings()]


def get_contact(conn: Connection, contact_id: int) -> dict[str, Any]:
    row = conn.execute(_query().where(contacts.c.id == contact_id)).mappings().first()
    if row is None:
        raise not_found("Contact")
    return authors.to_api(row)


def contact_page(conn: Connection, contact_id: int) -> dict[str, Any]:
    contact = get_contact(conn, contact_id)
    contact["deals"] = deals_service.list_deals(conn, deals.c.contact_id == contact_id)
    contact["timeline"] = activities_service.contact_timeline(conn, contact_id)
    return contact


def create_contact(conn: Connection, data: ContactIn, person_id: str) -> dict[str, Any]:
    require_row(conn, organizations, data.organization_id, "organization_id")
    new_id = conn.execute(
        insert(contacts)
        .values(**data.model_dump(), created_by=person_id, updated_by=person_id)
        .returning(contacts.c.id)
    ).scalar_one()
    return get_contact(conn, new_id)


def update_contact(
    conn: Connection, contact_id: int, data: ContactIn, person_id: str
) -> dict[str, Any]:
    get_contact(conn, contact_id)
    require_row(conn, organizations, data.organization_id, "organization_id")
    conn.execute(
        update(contacts)
        .where(contacts.c.id == contact_id)
        .values(**data.model_dump(), updated_by=person_id)
    )
    return get_contact(conn, contact_id)


def _activity_split(contact_id: int):
    on_contact = activities.c.contact_id == contact_id
    contact_only = and_(on_contact, activities.c.deal_id.is_(None))
    shared = and_(on_contact, activities.c.deal_id.is_not(None))
    return contact_only, shared


def _count(conn: Connection, table, condition) -> int:
    return conn.execute(select(func.count()).select_from(table).where(condition)).scalar_one()


def delete_impact(conn: Connection, contact_id: int) -> dict[str, int]:
    get_contact(conn, contact_id)
    contact_only, shared = _activity_split(contact_id)
    return {
        "deals": _count(conn, deals, deals.c.contact_id == contact_id),
        "activities_deleted": _count(conn, activities, contact_only),
        "activities_kept": _count(conn, activities, shared),
    }


def _delete_contact_row(conn: Connection, contact_id: int) -> None:
    # Deals keep going, with no main contact (ON DELETE SET NULL).
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))


def delete_contact(conn: Connection, contact_id: int) -> None:
    """Delete its contact-only activities; keep shared ones without the contact."""
    get_contact(conn, contact_id)
    contact_only, shared = _activity_split(contact_id)
    conn.execute(delete(activities).where(contact_only))
    # Losing a link isn't a change to the activity (spec BR-17).
    conn.execute(
        update(activities).where(shared).values(contact_id=None, updated_at=activities.c.updated_at)
    )
    _delete_contact_row(conn, contact_id)
