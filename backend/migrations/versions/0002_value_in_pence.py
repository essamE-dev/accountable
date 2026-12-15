"""Rename deals.value_cents to value_pence. The amounts stay as they are."""

from alembic import op

revision = "0002"
down_revision = "0001"


def upgrade() -> None:
    # Not batch_alter_table: it drops the old table, which would unlink every activity
    # from its deal while foreign keys are on.
    op.alter_column("deals", "value_cents", new_column_name="value_pence")
