import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DB = BACKEND_DIR / "data" / "accountable.db"


def db_path() -> Path:
    """The database file. ACCOUNTABLE_DB points it elsewhere (tests use their own)."""
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB).resolve()
