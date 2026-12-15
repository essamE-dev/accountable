import shutil
from datetime import date

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from fastapi.testclient import TestClient
from sqlalchemy import Connection, inspect, text
from sqlalchemy.exc import OperationalError

from backend.app.core import db, tables
from backend.app.core import migrate as migrate_module
from backend.app.core.config import db_path
from backend.app.core.migrate import migrate
from backend.app.main import create_app
from backend.app.seed import run as seed
from backend.tests.conftest import MAYA

# The tables as the app made them before it had migrations, copied from SQLite.
OLD_TABLES = (
    """CREATE TABLE organizations (
        id INTEGER NOT NULL, name VARCHAR NOT NULL, website VARCHAR, industry VARCHAR,
        notes TEXT, created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL,
        PRIMARY KEY (id))""",
    """CREATE TABLE contacts (
        id INTEGER NOT NULL, name VARCHAR NOT NULL, email VARCHAR NOT NULL, phone VARCHAR,
        job_title VARCHAR, organization_id INTEGER, status VARCHAR NOT NULL,
        created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL, PRIMARY KEY (id),
        FOREIGN KEY(organization_id) REFERENCES organizations (id) ON DELETE SET NULL)""",
    "CREATE INDEX ix_contacts_organization_id ON contacts (organization_id)",
    """CREATE TABLE deals (
        id INTEGER NOT NULL, name VARCHAR NOT NULL, organization_id INTEGER, contact_id INTEGER,
        stage VARCHAR NOT NULL, value_cents INTEGER NOT NULL, probability INTEGER NOT NULL,
        close_date DATE NOT NULL, position FLOAT NOT NULL, created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL, PRIMARY KEY (id),
        FOREIGN KEY(organization_id) REFERENCES organizations (id) ON DELETE SET NULL,
        FOREIGN KEY(contact_id) REFERENCES contacts (id) ON DELETE SET NULL)""",
    "CREATE INDEX ix_deals_contact_id ON deals (contact_id)",
    "CREATE INDEX ix_deals_organization_id ON deals (organization_id)",
    """CREATE TABLE activities (
        id INTEGER NOT NULL, type VARCHAR NOT NULL, description TEXT NOT NULL,
        occurred_at DATETIME NOT NULL, contact_id INTEGER, deal_id INTEGER, follow_up_date DATE,
        follow_up_done BOOLEAN NOT NULL, from_stage VARCHAR, to_stage VARCHAR,
        created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL, PRIMARY KEY (id),
        FOREIGN KEY(contact_id) REFERENCES contacts (id) ON DELETE SET NULL,
        FOREIGN KEY(deal_id) REFERENCES deals (id) ON DELETE SET NULL)""",
    "CREATE INDEX ix_activities_contact_id ON activities (contact_id)",
    "CREATE INDEX ix_activities_deal_id ON activities (deal_id)",
)
THEN = "'2026-12-01 09:00:00.000000'"
OLD_RECORDS = (
    f"INSERT INTO organizations VALUES (1, 'Acme Ltd', NULL, NULL, NULL, {THEN}, {THEN})",
    f"""INSERT INTO contacts VALUES
        (1, 'Dana Whitfield', 'dana@acme.com', NULL, NULL, 1, 'lead', {THEN}, {THEN})""",
    f"""INSERT INTO deals VALUES
        (1, 'Multi-site licence', 1, 1, 'new', 1250050, 10, '2027-01-31', 1.0, {THEN}, {THEN})""",
    f"""INSERT INTO activities VALUES
        (1, 'call', 'Intro call', {THEN}, NULL, 1, NULL, 0, NULL, NULL, {THEN}, {THEN})""",
)


@pytest.fixture
def no_database() -> None:
    db.dispose_engine()
    db_path().unlink()


@pytest.fixture
def old_database(no_database) -> None:
    """A database from before migrations, with one of each record."""
    with db.get_engine().begin() as conn:
        for statement in (*OLD_TABLES, *OLD_RECORDS):
            conn.execute(text(statement))


def schema_differences(conn: Connection, compare_type: bool = True) -> list:
    context = MigrationContext.configure(conn, opts={"compare_type": compare_type})
    return compare_metadata(context, tables.metadata)


def test_a_new_database_matches_tables_py(no_database):
    assert migrate() is True
    with db.get_engine().connect() as conn:
        assert schema_differences(conn) == []


def test_an_old_database_matches_tables_py_after_migrating(old_database):
    assert migrate() is False
    with db.get_engine().connect() as conn:
        # Old files say INTEGER for the value, not BIGINT. SQLite stores both as 64-bit.
        assert schema_differences(conn, compare_type=False) == []
        columns = {column["name"] for column in inspect(conn).get_columns("deals")}
    assert "value_pence" in columns
    assert "value_cents" not in columns


def test_an_old_database_keeps_its_records_and_links(old_database):
    with TestClient(create_app(), headers=MAYA) as client:
        [deal] = client.get("/api/deals").json()
        assert deal["name"] == "Multi-site licence"
        assert deal["value"] == 12500.50
        assert date.fromisoformat(deal["close_date"]) == date(2027, 1, 31)
        assert deal["contact_id"] == 1
        assert deal["created_by"] is None and deal["updated_by"] is None
        [activity] = client.get("/api/deals/1").json()["timeline"]
        assert activity["description"] == "Intro call"
        assert activity["created_by"] is None and activity["updated_by"] is None


def test_migrating_again_changes_nothing(old_database):
    migrate()
    before = db_path().read_bytes()
    assert migrate() is False
    assert db_path().read_bytes() == before


def test_a_failed_migration_stops_the_app_and_changes_nothing(old_database, tmp_path, monkeypatch):
    broken = tmp_path / "migrations"
    shutil.copytree(migrate_module.MIGRATIONS, broken)
    newest = max(path.stem[:4] for path in (broken / "versions").glob("*.py"))
    (broken / "versions" / "9999_broken.py").write_text(
        "from alembic import op\n"
        f"revision, down_revision = '9999', '{newest}'\n"
        "def upgrade():\n"
        "    op.drop_table('activities')\n"
        "    op.drop_table('no_such_table')\n"
    )
    monkeypatch.setattr(migrate_module, "MIGRATIONS", broken)
    before = db_path().read_bytes()
    with (
        pytest.raises(OperationalError, match="no_such_table"),
        TestClient(create_app(), headers=MAYA),
    ):
        pass
    assert db_path().read_bytes() == before


def test_an_empty_database_file_gets_the_sample_data(no_database):
    """New means no tables (SD-5), whether or not the file is there."""
    db_path().touch()
    with TestClient(create_app(), headers=MAYA) as client:
        assert len(client.get("/api/deals").json()) == 43


def test_deleted_sample_data_does_not_come_back(client):
    """The fixtures leave the tables empty, like a team that deleted every record."""
    assert client.get("/api/deals").json() == []


def test_a_failed_seed_leaves_the_database_new(no_database, monkeypatch):
    """Otherwise the next start would find tables and never add the sample data."""

    def broken(*_args):
        raise RuntimeError("seed failed")

    real = seed.build
    monkeypatch.setattr(seed, "build", broken)
    with pytest.raises(RuntimeError, match="seed failed"), TestClient(create_app()):
        pass
    monkeypatch.setattr(seed, "build", real)
    with TestClient(create_app(), headers=MAYA) as client:
        assert len(client.get("/api/deals").json()) == 43


def test_tables_that_are_not_ours_do_not_count_as_an_old_database(no_database):
    """A Supabase project can have tables of its own before the app first starts (SD-5)."""
    with db.get_engine().begin() as conn:
        conn.execute(text("CREATE TABLE someone_elses (id INTEGER)"))
    with TestClient(create_app(), headers=MAYA) as client:
        assert len(client.get("/api/deals").json()) == 43
