"""Finds organizations, contacts and deals by name, for the search box in the top bar."""

import unicodedata
from typing import Any

from sqlalchemy import Connection, Row, Select, select

from backend.app.core.tables import contacts, deals, organizations
from backend.app.deals.rules import STAGE_NAMES

MAX_RESULTS = 5
NO_ORGANIZATION = "No organization"


_ORGANIZATIONS = select(organizations.c.id, organizations.c.name, organizations.c.industry)
_CONTACTS = select(
    contacts.c.id, contacts.c.name, organizations.c.name.label("organization")
).outerjoin_from(contacts, organizations, contacts.c.organization_id == organizations.c.id)
_DEALS = select(
    deals.c.id, deals.c.name, deals.c.stage, organizations.c.name.label("organization")
).outerjoin_from(deals, organizations, deals.c.organization_id == organizations.c.id)


def search(conn: Connection, text: str) -> dict[str, Any]:
    wanted = _comparable(text.strip())
    return {
        "organizations": _group(conn, wanted, _ORGANIZATIONS, lambda row: row.industry),
        "contacts": _group(conn, wanted, _CONTACTS, _organization),
        "deals": _group(
            conn, wanted, _DEALS, lambda row: f"{_organization(row)}, {STAGE_NAMES[row.stage]}"
        ),
    }


def _organization(row: Row) -> str:
    return row.organization or NO_ORGANIZATION


def _comparable(text: str) -> str:
    """Ignores case for every letter, and how an accent was typed. Accents still matter."""
    return unicodedata.normalize("NFC", unicodedata.normalize("NFC", text).casefold())


def _group(conn: Connection, wanted: str, query: Select, detail) -> dict[str, Any]:
    """Matched here and not in SQL, where the two databases treat case and order differently."""
    if not wanted:
        return {"total": 0, "results": []}
    matches = []
    for row in conn.execute(query):
        name = _comparable(row.name)
        if wanted in name:
            matches.append((not name.startswith(wanted), name, row.id, row))
    matches.sort(key=lambda match: match[:3])
    return {
        "total": len(matches),
        "results": [
            {"id": row.id, "name": row.name, "detail": detail(row)}
            for *_, row in matches[:MAX_RESULTS]
        ],
    }
