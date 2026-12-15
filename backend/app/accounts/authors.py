"""Adds who added and last changed each record to a query and its rows (spec DM-7, API-14)."""

from collections.abc import Mapping
from typing import Any

from sqlalchemy import Column, Select, Table, func

from backend.app.core import clock
from backend.app.core.tables import people

_creators = people.alias("creators")
_changers = people.alias("changers")


def columns(table: Table) -> list[Column]:
    """A record's columns without its authors' IDs, which with_authors turns into names."""
    return [column for column in table.c if column.name not in ("created_by", "updated_by")]


def with_authors(query: Select, table: Table) -> Select:
    """Add the names to show, or null where nobody was recorded."""
    return (
        query.add_columns(
            func.coalesce(_creators.c.name, _creators.c.email).label("created_by"),
            func.coalesce(_changers.c.name, _changers.c.email).label("updated_by"),
        )
        .outerjoin(_creators, table.c.created_by == _creators.c.id)
        .outerjoin(_changers, table.c.updated_by == _changers.c.id)
    )


def to_api(row: Mapping[Any, Any]) -> dict[str, Any]:
    """A row as the API sends it, with its stored UTC times in the app's local time."""
    record = dict(row)
    for name in ("created_at", "updated_at"):
        record[name] = clock.to_local(record[name])
    return record
