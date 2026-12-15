"""The database engine. The only SQLite-specific code in the backend lives here."""

from collections.abc import Generator, Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Connection, Engine, create_engine, event
from sqlalchemy.pool import NullPool

from backend.app.core.config import db_path

_engine: Engine | None = None
_engine_path: Path | None = None


def _switch_on_foreign_keys(dbapi_connection, _record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON")
    cursor.close()


def get_engine() -> Engine:
    """The engine for the current database path, made on first use."""
    global _engine, _engine_path
    path = db_path()
    if _engine is None or _engine_path != path:
        if _engine is not None:
            _engine.dispose()
        path.parent.mkdir(parents=True, exist_ok=True)
        # No pool: each request opens the file afresh. Sync tools (OneDrive, Dropbox) can
        # swap the file for a copy, and a pooled connection would keep writing to the old
        # one and fail with "attempt to write a readonly database". Opening SQLite is cheap.
        _engine = create_engine(
            f"sqlite:///{path}", connect_args={"check_same_thread": False}, poolclass=NullPool
        )
        event.listen(_engine, "connect", _switch_on_foreign_keys)
        _engine_path = path
    return _engine


def dispose_engine() -> None:
    global _engine, _engine_path
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _engine_path = None


@contextmanager
def migration_connection() -> Generator[Connection]:
    """One transaction for all the migrations, holding the database's write lock.

    Python's SQLite driver doesn't open a transaction for table changes by itself, so
    without BEGIN a failed migration would leave the database half changed. IMMEDIATE
    makes a second copy of the app wait its turn.
    """
    with get_engine().begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        yield conn


def get_conn() -> Iterator[Connection]:
    """FastAPI dependency: one connection and one transaction per request.

    Any error inside the request rolls the whole transaction back.
    """
    with get_engine().begin() as conn:
        yield conn


# Route parameter type that gives the route its request's connection.
Conn = Annotated[Connection, Depends(get_conn)]
