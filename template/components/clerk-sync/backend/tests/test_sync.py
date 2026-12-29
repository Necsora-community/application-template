import io
import json
import urllib.request

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from fastapi.testclient import TestClient
from necsora_core.events import make_event, subject_for
from sqlalchemy import text

from clerk_sync import SCHEMA
from clerk_sync.db import make_engine, run_migrations
from clerk_sync.handlers import USER_CREATED, USER_DEACTIVATED
from clerk_sync.main import build_app
from clerk_sync.models import metadata
from clerk_sync.settings import Settings


@pytest.fixture
def clerk(monkeypatch):
    """Stands for the Clerk API: the calls made, and the accounts that exist."""
    state = {"calls": [], "users": {}}

    def urlopen(request, timeout):
        path = request.full_url.removeprefix("https://api.clerk.com/v1")
        body = json.loads(request.data) if request.data else None
        state["calls"].append((request.get_method(), path, body))
        if path.startswith("/users?"):
            found = [{"id": i} for e, i in state["users"].items() if e.split("@")[0] in path]
            return io.BytesIO(json.dumps(found).encode())
        return io.BytesIO(b"{}")

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)
    return state


def deliver(db_url, type_, data, *, customer="acme", secret="test-key"):
    settings = Settings(
        _env_file=None,
        db_url=db_url,
        auth_mode="none",
        clerk_sync_secret_key=secret,
        clerk_sync_customer="acme",
    )
    app = build_app(settings)
    event = make_event("necsora-identity", type_, data, customer_id=customer, tenant_id="demo")
    with TestClient(app) as client:
        payload = json.dumps(event).encode()
        client.portal.call(app.state.bus.broker.publish, subject_for(type_), payload, event["id"])


NEW = {"userId": "u1", "email": "ada@example.com", "displayName": "Ada Lovelace"}


def test_a_new_user_gets_an_account(db_url, clerk):
    deliver(db_url, USER_CREATED, NEW)
    assert clerk["calls"][-1] == (
        "POST",
        "/users",
        {
            "email_address": ["ada@example.com"],
            "first_name": "Ada",
            "last_name": "Lovelace",
            "skip_password_requirement": True,
        },
    )


def test_an_existing_account_is_left_alone(db_url, clerk):
    clerk["users"]["ada@example.com"] = "user_1"
    deliver(db_url, USER_CREATED, NEW)
    assert [c[0] for c in clerk["calls"]] == ["GET"]


def test_a_deactivated_user_is_banned(db_url, clerk):
    clerk["users"]["ada@example.com"] = "user_1"
    deliver(db_url, USER_DEACTIVATED, {"userId": "u1", "email": "ada@example.com"})
    assert clerk["calls"][-1][:2] == ("POST", "/users/user_1/ban")


@pytest.mark.parametrize("options", [{"customer": "other"}, {"secret": ""}])
def test_nothing_is_sent_for_others_or_without_a_key(db_url, clerk, options):
    deliver(db_url, USER_CREATED, NEW, **options)
    assert clerk["calls"] == []


def test_the_migrated_schema_is_the_one_of_the_models(db_url):
    engine = make_engine(db_url, SCHEMA)
    run_migrations(engine)
    with engine.connect() as connection:
        connection.execute(text(f"SET search_path TO {SCHEMA}"))
        assert compare_metadata(MigrationContext.configure(connection), metadata) == []
