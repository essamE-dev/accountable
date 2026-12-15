import os
import shutil
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier

from fastapi.testclient import TestClient
from sqlalchemy import event, select

from backend.app.core import clock, db, tables
from backend.app.core.config import db_path
from backend.app.seed.run import reset_to_sample_data
from backend.tests.conftest import FIXED_NOW


def test_writes_still_work_after_the_file_is_swapped_between_requests(client, make):
    """Sync tools such as OneDrive replace the database file with a copy (a new inode)."""
    make.org(name="Before swap")
    path = db_path()
    copy = path.with_suffix(".copy")
    shutil.copy2(path, copy)
    before = path.stat().st_ino
    os.replace(copy, path)
    assert path.stat().st_ino != before

    response = client.post("/api/organizations", json={"name": "After swap"})
    assert response.status_code == 201, response.text
    names = [o["name"] for o in client.get("/api/organizations").json()]
    assert names == ["After swap", "Before swap"]


def person(conn, **fields):
    values = {"id": "u1", "name": "Maya Torres", "email": "maya@example.com", **fields}
    db.insert_or_update(conn, tables.people, values)


def all_people():
    with db.get_engine().connect() as conn:
        return [dict(row) for row in conn.execute(select(tables.people)).mappings()]


def test_adding_the_same_person_twice_at_once_makes_one_row():
    """The dashboard's first requests arrive together, and each tries to add the person."""
    ready = Barrier(2)

    def add():
        with db.get_engine().begin() as conn:
            assert conn.execute(select(tables.people)).all() == []
            ready.wait()
            person(conn)

    with ThreadPoolExecutor() as pool:
        for future in [pool.submit(add), pool.submit(add)]:
            future.result()
    assert len(all_people()) == 1


def test_updating_a_person_keeps_when_they_were_added():
    with db.get_engine().begin() as conn:
        person(conn)
    clock.fix(FIXED_NOW + timedelta(days=1))
    with db.get_engine().begin() as conn:
        person(conn, name="Maya Torres-Hill")
    [row] = all_people()
    assert row["name"] == "Maya Torres-Hill"
    assert row["updated_at"] - row["created_at"] == timedelta(days=1)


def test_a_new_record_after_the_seed_gets_the_next_id(client, make):
    reset_to_sample_data()
    assert make.org()["id"] == 16


def test_a_save_that_fails_at_the_last_moment_is_not_reported_as_saved(client, monkeypatch):
    """The commit has to finish before the reply is sent, or a failed one looks like a success."""

    def lost_connection(_conn):
        raise RuntimeError("connection lost")

    event.listen(db.get_engine(), "commit", lost_connection)
    client_that_shows_errors = TestClient(
        client.app, headers=client.headers, raise_server_exceptions=False
    )
    response = client_that_shows_errors.post("/api/organizations", json={"name": "Acme Ltd"})
    assert response.status_code == 500
