"""The tables, in SQLAlchemy Core. Changing one needs a migration in backend/migrations."""

from sqlalchemy import (
    BigInteger,
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
)

from backend.app.core import clock

metadata = MetaData()


def _timestamps() -> list[Column]:
    return [
        Column("created_at", DateTime, nullable=False, default=clock.utc_now),
        Column(
            "updated_at", DateTime, nullable=False, default=clock.utc_now, onupdate=clock.utc_now
        ),
    ]


def _authors() -> list[Column]:
    """Who added and last changed a record. Empty on records from before sign-in (DM-7)."""
    return [Column(name, Text, ForeignKey("people.id")) for name in ("created_by", "updated_by")]


people = Table(
    "people",
    metadata,
    Column("id", Text, primary_key=True),  # their Supabase user ID
    Column("name", Text),
    Column("email", Text, nullable=False),
    *_timestamps(),
)

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    *_timestamps(),
    *_authors(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String, nullable=False),
    Column("phone", String),
    Column("job_title", String),
    Column(
        "organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL"), index=True
    ),
    Column("status", String, nullable=False),
    *_timestamps(),
    *_authors(),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column(
        "organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL"), index=True
    ),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("stage", String, nullable=False),
    Column("value_pence", BigInteger, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    Column("position", Float, nullable=False),
    *_timestamps(),
    *_authors(),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="SET NULL"), index=True),
    Column("follow_up_date", Date),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    Column("from_stage", String),
    Column("to_stage", String),
    *_timestamps(),
    *_authors(),
)

RECORD_TABLES = (organizations, contacts, deals, activities)
# In the order they can be filled: each comes after the tables it links to.
ALL_TABLES = (people, *RECORD_TABLES)
