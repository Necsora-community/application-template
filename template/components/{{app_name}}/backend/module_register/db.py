from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, create_engine

from .rls import scope_to_tenant

MIGRATIONS_DIR = Path(__file__).parent / "migrations"


def make_engine(url: str, schema: str) -> Engine:
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            url = "postgresql+psycopg://" + url.removeprefix(prefix)
    if url.startswith("sqlite"):  # tests and local development: no schemas
        return create_engine(url, connect_args={"check_same_thread": False})
    engine = create_engine(url, pool_pre_ping=True)
    scope_to_tenant(engine, schema)
    # Tables are declared without a schema and mapped to this component's schema here.
    return engine.execution_options(schema_translate_map={None: schema})


def run_migrations(engine: Engine) -> None:
    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS_DIR))
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
