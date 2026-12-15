"""One source of 'now' and 'today' for every rule, so tests can fix the date.

Dates are the computer's local date (spec concern 8).
"""

from datetime import UTC, date, datetime

_fixed_now: datetime | None = None


def now() -> datetime:
    """Local date and time, without time zone, to the minute's second."""
    if _fixed_now is not None:
        return _fixed_now
    return datetime.now().replace(microsecond=0)


def today() -> date:
    return now().date()


def utc_now() -> datetime:
    """Timestamp for created_at and updated_at, in UTC without time zone."""
    moment = _fixed_now.astimezone(UTC) if _fixed_now is not None else datetime.now(UTC)
    return moment.replace(tzinfo=None, microsecond=0)


def to_local(stored: datetime) -> datetime:
    """A stored UTC time as the app's local date and time, like now()."""
    return stored.replace(tzinfo=UTC).astimezone().replace(tzinfo=None)


def fix(moment: datetime | None) -> None:
    """Fix 'now' for tests. Pass None to go back to the real clock."""
    global _fixed_now
    _fixed_now = moment
