"""The tables as they were before the app had migrations.

Written out in full, not taken from tables.py, because tables.py moves on and this must not.
"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None


def _timestamps() -> list[sa.Column]:
    return [
        sa.Column("created_at", sa.DateTime, nullable=False),
        sa.Column("updated_at", sa.DateTime, nullable=False),
    ]


def _link(column: str, table: str) -> sa.Column:
    foreign_key = sa.ForeignKey(f"{table}.id", ondelete="SET NULL")
    return sa.Column(column, sa.Integer, foreign_key, index=True)


def upgrade() -> None:
    op.create_table(
        "organizations",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("website", sa.String),
        sa.Column("industry", sa.String),
        sa.Column("notes", sa.Text),
        *_timestamps(),
    )
    op.create_table(
        "contacts",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("email", sa.String, nullable=False),
        sa.Column("phone", sa.String),
        sa.Column("job_title", sa.String),
        _link("organization_id", "organizations"),
        sa.Column("status", sa.String, nullable=False),
        *_timestamps(),
    )
    op.create_table(
        "deals",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String, nullable=False),
        _link("organization_id", "organizations"),
        _link("contact_id", "contacts"),
        sa.Column("stage", sa.String, nullable=False),
        # Big, because an ordinary Postgres integer stops at about 21 million pounds in pence.
        # SQLite integers are always 64-bit, so older databases need no change.
        sa.Column("value_cents", sa.BigInteger, nullable=False),
        sa.Column("probability", sa.Integer, nullable=False),
        sa.Column("close_date", sa.Date, nullable=False),
        sa.Column("position", sa.Float, nullable=False),
        *_timestamps(),
    )
    op.create_table(
        "activities",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("type", sa.String, nullable=False),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("occurred_at", sa.DateTime, nullable=False),
        _link("contact_id", "contacts"),
        _link("deal_id", "deals"),
        sa.Column("follow_up_date", sa.Date),
        sa.Column("follow_up_done", sa.Boolean, nullable=False),
        sa.Column("from_stage", sa.String),
        sa.Column("to_stage", sa.String),
        *_timestamps(),
    )
