"""Brings the database up to date when the app starts (spec DM-8)."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect

from backend.app.core import db

MIGRATIONS = Path(__file__).parents[2] / "migrations"
VERSION_TABLE = "alembic_version"
BEFORE_MIGRATIONS = "0001"


def migrate() -> bool:
    """Run the migrations the database hasn't had. True if it had no tables before (SD-5)."""
    with db.migration_connection() as conn:
        tables_before = inspect(conn).get_table_names()
        config = Config()
        config.set_main_option("script_location", str(MIGRATIONS))
        config.attributes["connection"] = conn
        if tables_before and VERSION_TABLE not in tables_before:
            command.stamp(config, BEFORE_MIGRATIONS)
        command.upgrade(config, "head")
    return not tables_before
