"""Run with:  uvicorn clerk_sync.main:build_app --factory"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from necsora_core import create_app
from necsora_core.events import EventBus, broker_from_url
from sqlalchemy import text

from . import COMPONENT, SCHEMA, __version__, handlers
from .clerk import Clerk
from .db import make_engine, run_migrations
from .models import event_tables
from .settings import Settings


def build_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    engine = make_engine(settings.db_url, SCHEMA)
    bus = EventBus(
        component=COMPONENT,
        engine=engine,
        tables=event_tables,
        broker=broker_from_url(settings.bus_url),
    )
    clerk = Clerk(settings.clerk_sync_api_url, settings.clerk_sync_secret_key)
    handlers.register(bus, clerk, settings.clerk_sync_customer)

    def database_ready() -> None:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        if settings.clerk_sync_migrate_on_start:
            run_migrations(engine)
        await bus.start()
        try:
            yield
        finally:
            await bus.stop()
            engine.dispose()

    app = create_app(
        name=COMPONENT,
        version=__version__,
        settings=settings,
        description="Keeps the Clerk accounts aligned with the users of necsora-identity",
        ready_checks={"database": database_ready},
        lifespan=lifespan,
    )
    app.state.bus = bus
    return app
