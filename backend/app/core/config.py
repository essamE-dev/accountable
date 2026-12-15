"""The app's mode and settings, from environment variables (spec C13 and CMD-5)."""

import os
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy import URL, make_url
from sqlalchemy.exc import ArgumentError

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DB = BACKEND_DIR / "data" / "accountable.db"
TEAM_SETTINGS = ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY")
POSTGRES_SCHEMES = ("postgres", "postgresql", "postgresql+psycopg")


class SettingsError(Exception):
    """The app can't run with these settings. The message never includes a setting's value."""


@dataclass(frozen=True)
class Settings:
    local: bool
    database: URL  # prints with its password hidden
    supabase_url: str = ""
    publishable_key: str = ""


def db_path() -> Path:
    """Local mode's database file. ACCOUNTABLE_DB points it elsewhere (tests use their own)."""
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB).resolve()


def is_local() -> bool:
    """Local mode has to be asked for, so the team's app can't slip into it by accident."""
    local = os.environ.get("ACCOUNTABLE_MODE") == "local"
    if local and os.environ.get("RENDER"):
        raise SettingsError("ACCOUNTABLE_MODE=local can't be used on Render. Remove it there.")
    return local


def load() -> Settings:
    if is_local():
        return Settings(local=True, database=URL.create("sqlite", database=str(db_path())))
    values = {name: os.environ.get(name, "").strip() for name in TEAM_SETTINGS}
    missing = [name for name, value in values.items() if not value]
    if missing:
        raise SettingsError(
            f"Missing settings: {', '.join(missing)}. Add them to .env, or in Render's dashboard. "
            "To run without Supabase, use npm run dev."
        )
    return Settings(
        local=False,
        database=_postgres_url(values["DATABASE_URL"]),
        supabase_url=values["SUPABASE_URL"].rstrip("/"),
        publishable_key=values["SUPABASE_PUBLISHABLE_KEY"],
    )


def _postgres_url(address: str) -> URL:
    try:
        url = make_url(address)
    except (ArgumentError, ValueError):
        url = None
    if url is None or url.drivername not in POSTGRES_SCHEMES:
        raise SettingsError(
            "DATABASE_URL isn't a Postgres address, like postgresql://..."
        ) from None
    if "sslmode" not in url.query:
        # The driver's own default falls back to an unencrypted connection.
        url = url.update_query_dict({"sslmode": "require"})
    return url.set(drivername="postgresql+psycopg")
