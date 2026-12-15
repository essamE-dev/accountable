"""The database engine, and everything that differs between SQLite and Postgres."""

from collections.abc import Generator, Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Annotated, Any

from fastapi import Depends
from sqlalchemy import URL, Connection, Engine, Table, create_engine, event, func, select
from sqlalchemy.dialects import postgresql, sqlite
from sqlalchemy.pool import NullPool

from backend.app.core import config

# Supabase's free plan allows few connections, and drops the ones left idle.
POOL_SIZE = 5
POOL_RECYCLE_SECONDS = 300
CONNECT_TIMEOUT_SECONDS = 10
# Any number does, as long as every copy of the app uses the same one.
MIGRATION_LOCK = 20261215

_engine: Engine | None = None
_engine_url: URL | None = None


def _switch_on_foreign_keys(dbapi_connection, _record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON")
    cursor.close()


def _sqlite_engine(url: URL) -> Engine:
    Path(url.database or "").parent.mkdir(parents=True, exist_ok=True)
    # No pool: each request opens the file afresh. Sync tools (OneDrive, Dropbox) can
    # swap the file for a copy, and a pooled connection would keep writing to the old
    # one and fail with "attempt to write a readonly database". Opening SQLite is cheap.
    engine = create_engine(url, connect_args={"check_same_thread": False}, poolclass=NullPool)
    event.listen(engine, "connect", _switch_on_foreign_keys)
    return engine


def _postgres_engine(url: URL) -> Engine:
    return create_engine(
        url,
        pool_size=POOL_SIZE,
        max_overflow=0,
        pool_pre_ping=True,
        pool_recycle=POOL_RECYCLE_SECONDS,
        connect_args={"connect_timeout": CONNECT_TIMEOUT_SECONDS},
    )


def get_engine() -> Engine:
    """The engine for the current settings, made on first use."""
    global _engine, _engine_url
    url = config.load().database
    if _engine is None or _engine_url != url:
        dispose_engine()
        is_sqlite = url.get_backend_name() == "sqlite"
        _engine = _sqlite_engine(url) if is_sqlite else _postgres_engine(url)
        _engine_url = url
    return _engine


def dispose_engine() -> None:
    global _engine, _engine_url
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _engine_url = None


def is_postgres(conn: Connection) -> bool:
    return conn.dialect.name == "postgresql"


@contextmanager
def migration_connection() -> Generator[Connection]:
    """One transaction for all the migrations, which a second copy of the app waits for.

    Python's SQLite driver doesn't open a transaction for table changes by itself, so
    without BEGIN a failed migration would leave the database half changed. IMMEDIATE
    takes the write lock. Postgres lets go of its lock when the transaction ends.
    """
    with get_engine().begin() as conn:
        if is_postgres(conn):
            conn.execute(select(func.pg_advisory_xact_lock(MIGRATION_LOCK)))
        else:
            conn.exec_driver_sql("BEGIN IMMEDIATE")
        yield conn


def insert_or_update(conn: Connection, table: Table, values: dict[str, Any]) -> None:
    """Add a row, or update the one with the same id, in one statement.

    Two requests can arrive together, and looking first would let both try to add it.
    """
    dialect = postgresql if is_postgres(conn) else sqlite
    new = dialect.insert(table).values(**values)
    changes = {name: value for name, value in values.items() if name != "id"}
    changes |= {c.name: new.excluded[c.name] for c in table.c if c.onupdate is not None}
    conn.execute(new.on_conflict_do_update(index_elements=[table.c.id], set_=changes))


def move_id_counters_on(conn: Connection, tables: tuple[Table, ...]) -> None:
    """After adding rows with their own ids, make the next new row follow the highest.

    SQLite does this by itself. Postgres would start at 1, and refuse the new row.
    """
    if not is_postgres(conn):
        return
    for table in tables:
        counter = func.pg_get_serial_sequence(table.name, "id")
        highest = select(func.max(table.c.id)).scalar_subquery()
        conn.execute(select(func.setval(counter, highest)))


def get_conn() -> Iterator[Connection]:
    """FastAPI dependency: one connection and one transaction per request.

    Any error inside the request rolls the whole transaction back.
    """
    with get_engine().begin() as conn:
        yield conn


# Route parameter type that gives the route its request's connection. The "function" scope
# commits before the reply is sent. Otherwise a failed commit would look like a success, and
# a page that loads straight after a save could miss it.
Conn = Annotated[Connection, Depends(get_conn, scope="function")]
