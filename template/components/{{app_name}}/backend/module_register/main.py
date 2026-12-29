"""Run with:  uvicorn module_register.main:build_app --factory

The modules are called with the token of whoever asks: its customer (`tid`) is therefore the
right one, and the caller also needs the write scope of the module being installed.
"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from contextvars import ContextVar

from fastapi import FastAPI, Request
from necsora_core import (
    HttpModules,
    ModuleRegistry,
    create_app,
    registry_router,
    usage_router,
)
from sqlalchemy import text
from sqlalchemy.exc import DataError

from . import COMPONENT, SCHEMA, __version__
from .avatar import avatar_router
from .db import make_engine, run_migrations
from .errors import invalid_value
from .models import registry_tables, usage_tables
from .rls import SystemUsageMeter
from .settings import Settings

_authorization: ContextVar[str | None] = ContextVar("authorization", default=None)


def _caller_headers(name: str, customer_id: str) -> dict[str, str]:
    token = _authorization.get()
    return {"Authorization": token} if token else {}


def build_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    engine = make_engine(settings.db_url, SCHEMA)

    def database_ready() -> None:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        if settings.migrate_on_start:
            run_migrations(engine)
        try:
            yield
        finally:
            engine.dispose()

    app = create_app(
        name=COMPONENT,
        version=__version__,
        settings=settings,
        description="Register of the modules installed in each application tenant",
        ready_checks={"database": database_ready},
        lifespan=lifespan,
        usage=SystemUsageMeter(engine, usage_tables),
    )

    app.state.engine = engine

    @app.middleware("http")
    async def keep_token(request: Request, call_next):
        token = _authorization.set(request.headers.get("authorization"))
        try:
            return await call_next(request)
        finally:
            _authorization.reset(token)

    modules = HttpModules(url_for=settings.module_urls.get, headers_for=_caller_headers)
    registry = ModuleRegistry(engine, registry_tables, modules)
    app.include_router(registry_router(registry, COMPONENT), prefix="/v1")
    app.include_router(avatar_router(engine), prefix="/v1")
    app.include_router(usage_router(COMPONENT), prefix="/v1")
    app.add_exception_handler(DataError, invalid_value)
    return app
