from alembic import context
from sqlalchemy import text

from module_register import SCHEMA
from module_register.models import metadata

# Migrations run at startup, on the connection opened by db.run_migrations.
connection = context.config.attributes["connection"]
is_postgres = connection.dialect.name == "postgresql"
if is_postgres:
    connection.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{SCHEMA}"'))
    connection = connection.execution_options(schema_translate_map={None: SCHEMA})
context.configure(
    connection=connection,
    target_metadata=metadata,
    version_table_schema=SCHEMA if is_postgres else None,
)
with context.begin_transaction():
    context.run_migrations()
