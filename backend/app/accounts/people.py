"""The people who use Accountable (spec DM-6, BR-18)."""

from sqlalchemy import Connection, select

from backend.app.accounts.tokens import TokenPerson
from backend.app.core import db
from backend.app.core.tables import people


def save(conn: Connection, person: TokenPerson) -> None:
    """Keep the name and email from their token, so teammates can be shown who they are."""
    saved = conn.execute(select(people.c.name, people.c.email).where(people.c.id == person.id))
    if saved.first() != (person.name, person.email):
        values = {"id": person.id, "name": person.name, "email": person.email}
        db.insert_or_update(conn, people, values)


def initials(name: str | None, email: str) -> str:
    """First letters of the first and last words of the name, or the email's first letter."""
    words = name.split() if name else []
    if not words:
        return email[:1].upper()
    ends = words[:1] if len(words) == 1 else [words[0], words[-1]]
    return "".join(word[0] for word in ends).upper()
