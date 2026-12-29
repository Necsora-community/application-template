"""Row-Level Security on the tables with tenant data

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-29
"""

from alembic import op

from module_register import SCHEMA
from module_register.rls import create_tenant_role, enable_tenant_rls, tenant_role

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None

# table: is it keyed by the application tenant too?
TENANT_TABLES = {
    "installed_modules": True,
    "user_avatars": False,
    "usage_hourly": True,
    "usage_calls": True,
}


def upgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    create_tenant_role(SCHEMA)
    for table, by_tenant in TENANT_TABLES.items():
        enable_tenant_rls(SCHEMA, table, by_tenant=by_tenant)


def downgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    role = tenant_role(SCHEMA)  # the role stays: it belongs to the whole database server
    for table in TENANT_TABLES:
        op.execute(f"DROP POLICY tenant_isolation ON {SCHEMA}.{table}")
        op.execute(f"ALTER TABLE {SCHEMA}.{table} DISABLE ROW LEVEL SECURITY")
    op.execute(f"REVOKE ALL ON ALL TABLES IN SCHEMA {SCHEMA} FROM {role}")
