"""Add people, and who added and last changed each record. Close every table to Supabase's API."""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"

RECORD_TABLES = ("organizations", "contacts", "deals", "activities")


def upgrade() -> None:
    op.create_table(
        "people",
        sa.Column("id", sa.Text, primary_key=True),
        sa.Column("name", sa.Text),
        sa.Column("email", sa.Text, nullable=False),
        sa.Column("created_at", sa.DateTime, nullable=False),
        sa.Column("updated_at", sa.DateTime, nullable=False),
    )
    for table in RECORD_TABLES:
        for column in ("created_by", "updated_by"):
            # SQLite can only add a linked column with the link written inside it.
            op.add_column(
                table,
                sa.Column(column, sa.Text, sa.ForeignKey("people.id")),
                inline_references=True,
            )
    if op.get_bind().dialect.name == "postgresql":
        # Supabase offers every table to anyone with the publishable key. With row-level
        # security on and no policies, that key reads nothing (spec DM-9).
        for table in ("people", *RECORD_TABLES, "alembic_version"):
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
