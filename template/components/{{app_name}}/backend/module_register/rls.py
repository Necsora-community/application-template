"""Row-Level Security: the database itself keeps tenants apart.

A transaction that works for a customer (the token's `tid`, or the `customerid` of a consumed event)
runs as a role without privileges over other rows: it sees only that customer's data and, under
`/v1/tenants/{tenantId}`, only that application tenant's. The role matters because the login user
owns the tables (or is a superuser) and would ignore the policies.

Transactions with no customer are the component's own (migrations, event relay, usage writer) and
keep the login user. This protects against a forgotten filter, not against SQL injection, which
could switch the role back.

PostgreSQL only: SQLite, usable for local development, has no Row-Level Security.
"""

from collections.abc import Callable
from contextvars import Context

from alembic import op
from necsora_core import UsageMeter, context
from sqlalchemy import Connection, Engine, event


def tenant_role(schema: str) -> str:
    return f"{schema}_tenant"


def scope_to_tenant(engine: Engine, schema: str) -> None:
    """Make every transaction of ``engine`` that works for a customer subject to the policies."""

    @event.listens_for(engine, "begin")
    def begin(connection: Connection) -> None:
        customer = context.customer_id.get()
        if customer is None or connection.dialect.name != "postgresql":
            return
        # true: local to the transaction, nothing is left on the pooled connection
        connection.exec_driver_sql(
            "SELECT set_config('role', %s, true), set_config('app.customer_id', %s, true),"
            " set_config('app.tenant_id', %s, true)",
            (tenant_role(schema), customer, context.tenant_id.get() or ""),
        )


def _as_component[T](write: Callable[[], T]) -> T:
    return Context().run(write)


class SystemUsageMeter(UsageMeter):
    """Reading the usage first writes the pending rows of *every* customer, inside the request of
    one: those writes must not be limited to it."""

    def flush(self) -> int:
        return _as_component(super().flush)

    def flush_calls(self) -> int:
        return _as_component(super().flush_calls)


# --- for migrations -----------------------------------------------------------


def create_tenant_role(schema: str) -> None:
    role = tenant_role(schema)
    op.execute(
        f"DO $$ BEGIN CREATE ROLE {role} NOLOGIN NOSUPERUSER NOBYPASSRLS; "
        "EXCEPTION WHEN duplicate_object OR unique_violation THEN NULL; END $$"
    )
    op.execute(f"GRANT {role} TO CURRENT_USER")
    op.execute(f"GRANT USAGE ON SCHEMA {schema} TO {role}")


def enable_tenant_rls(schema: str, table: str, *, by_tenant: bool = True) -> None:
    """Give the tenant role access to ``table``, limited to the rows of the current tenant.

    Call it in the migration that creates a table with tenant data: without it the role has no
    access at all. ``by_tenant=False`` for tables keyed by the customer only."""
    role = tenant_role(schema)
    rows = "customer_id = current_setting('app.customer_id', true)"
    if by_tenant:
        # no application tenant: an account-level operation, over all of the customer's tenants
        rows += (
            " AND (coalesce(current_setting('app.tenant_id', true), '') = ''"
            " OR tenant_id = current_setting('app.tenant_id', true))"
        )
    op.execute(f"ALTER TABLE {schema}.{table} ENABLE ROW LEVEL SECURITY")
    op.execute(
        f"CREATE POLICY tenant_isolation ON {schema}.{table} TO {role} "
        f"USING ({rows}) WITH CHECK ({rows})"
    )
    op.execute(f"GRANT SELECT, INSERT, UPDATE, DELETE ON {schema}.{table} TO {role}")
    op.execute(f"GRANT USAGE ON SEQUENCE {schema}.seq_{table} TO {role}")
