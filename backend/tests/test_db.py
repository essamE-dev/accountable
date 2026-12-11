import os
import shutil

from backend.app.core.config import db_path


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
