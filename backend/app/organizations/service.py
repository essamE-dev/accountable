"""Organizations: list with counts, read with linked records, create, update, delete."""

from typing import Any

from sqlalchemy import Connection, delete, func, insert, select, update

from backend.app.accounts import authors
from backend.app.activities import service as activities_service
from backend.app.contacts import service as contacts_service
from backend.app.core.errors import not_found
from backend.app.core.tables import contacts, deals, organizations
from backend.app.deals import service as deals_service
from backend.app.deals.rules import OPEN_STAGES


def _query():
    org_id = organizations.c.id
    open_deal = (deals.c.organization_id == org_id) & deals.c.stage.in_(OPEN_STAGES)

    def count(table, condition):
        return select(func.count()).select_from(table).where(condition).scalar_subquery()

    query = select(
        *authors.columns(organizations),
        count(contacts, contacts.c.organization_id == org_id).label("contact_count"),
        count(deals, deals.c.organization_id == org_id).label("deal_count"),
        count(deals, open_deal).label("open_deal_count"),
        select(func.coalesce(func.sum(deals.c.value_pence), 0))
        .where(open_deal)
        .scalar_subquery()
        .label("open_pence"),
    )
    return authors.with_authors(query, organizations)


def _to_api(row: Any) -> dict[str, Any]:
    org = authors.to_api(row)
    org["open_value"] = deals_service.pence_to_pounds(org.pop("open_pence"))
    return org


def list_organizations(conn: Connection) -> list[dict[str, Any]]:
    query = _query().order_by(func.lower(organizations.c.name), organizations.c.id)
    return [_to_api(row) for row in conn.execute(query).mappings()]


def get_organization(conn: Connection, organization_id: int) -> dict[str, Any]:
    row = conn.execute(_query().where(organizations.c.id == organization_id)).mappings().first()
    if row is None:
        raise not_found("Organization")
    return _to_api(row)


def organization_page(conn: Connection, organization_id: int) -> dict[str, Any]:
    org = get_organization(conn, organization_id)
    org["contacts"] = contacts_service.list_contacts(
        conn, contacts.c.organization_id == organization_id
    )
    org["deals"] = deals_service.list_deals(conn, deals.c.organization_id == organization_id)
    org["timeline"] = activities_service.organization_timeline(conn, organization_id)
    return org


def create_organization(conn: Connection, values: dict[str, Any], person_id: str) -> dict[str, Any]:
    new_id = conn.execute(
        insert(organizations)
        .values(**values, created_by=person_id, updated_by=person_id)
        .returning(organizations.c.id)
    ).scalar_one()
    return get_organization(conn, new_id)


def update_organization(
    conn: Connection, organization_id: int, values: dict[str, Any], person_id: str
) -> dict[str, Any]:
    get_organization(conn, organization_id)
    conn.execute(
        update(organizations)
        .where(organizations.c.id == organization_id)
        .values(**values, updated_by=person_id)
    )
    return get_organization(conn, organization_id)


def delete_impact(conn: Connection, organization_id: int) -> dict[str, int]:
    org = get_organization(conn, organization_id)
    return {"contacts": org["contact_count"], "deals": org["deal_count"]}


def delete_organization(conn: Connection, organization_id: int) -> None:
    """Contacts and deals are kept, with no organization (ON DELETE SET NULL)."""
    get_organization(conn, organization_id)
    conn.execute(delete(organizations).where(organizations.c.id == organization_id))
