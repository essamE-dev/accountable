"""Run by Alembic for every command. The connection comes from core/migrate.py."""

from alembic import context

from backend.app.core.tables import metadata

context.configure(connection=context.config.attributes["connection"], target_metadata=metadata)
with context.begin_transaction():
    context.run_migrations()
