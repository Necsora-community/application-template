"""The database keeps customers apart even when a query forgets to filter."""

from necsora_core import context
from sqlalchemy import select, text

from module_register import SCHEMA
from module_register.models import user_avatars

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


def test_every_table_with_tenant_data_has_a_policy(client):
    query = text(
        "SELECT c.relname, c.relrowsecurity, "
        "EXISTS (SELECT 1 FROM pg_policy p WHERE p.polrelid = c.oid) AS has_policy "
        "FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace "
        "JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'customer_id' "
        "WHERE n.nspname = :schema AND c.relkind = 'r'"
    )
    with client.app.state.engine.connect() as connection:
        tables = connection.execute(query, {"schema": SCHEMA}).all()
    assert tables
    assert [t.relname for t in tables if not (t.relrowsecurity and t.has_policy)] == []


def test_a_query_without_filters_sees_only_the_current_customer(client, issuer):
    for customer in ("customer-a", "customer-b"):
        headers = issuer.headers("ada", customer=customer)
        assert client.put("/v1/me/avatar", content=PNG, headers=headers).status_code == 204

    token = context.customer_id.set("customer-a")
    try:
        with client.app.state.engine.connect() as connection:
            customers = connection.scalars(select(user_avatars.c.customer_id)).all()
    finally:
        context.customer_id.reset(token)
    assert customers == ["customer-a"]
