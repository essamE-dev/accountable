"""Brings the database up to date when the app starts (spec DM-8)."""

from collections.abc import Callable
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import Connection, inspect

from backend.app.core import db
from backend.app.core.tables import ALL_TABLES

MIGRATIONS = Path(__file__).parents[2] / "migrations"
VERSION_TABLE = "alembic_version"
BEFORE_MIGRATIONS = "0001"


def migrate(fill_new_database: Callable[[Connection], object] | None = None) -> bool:
    """Run the migrations the database hasn't had. True if it had none of our tables (SD-5).

    A new database is filled in the same transaction, so a failed first start leaves
    nothing behind and the next one starts afresh.
    """
    ours = {VERSION_TABLE, *(table.name for table in ALL_TABLES)}
    with db.migration_connection() as conn:
        found = ours & set(inspect(conn).get_table_names())
        config = Config()
        config.set_main_option("script_location", str(MIGRATIONS))
        config.attributes["connection"] = conn
        if found and VERSION_TABLE not in found:
            command.stamp(config, BEFORE_MIGRATIONS)
        command.upgrade(config, "head")
        if not found and fill_new_database is not None:
            fill_new_database(conn)
    return not found
