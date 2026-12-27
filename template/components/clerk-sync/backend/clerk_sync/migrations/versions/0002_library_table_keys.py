"""Table rules on the necsora-core tables (necsora-core 0.8.0)

Every table gets the primary key id_<table> from a sequence, created_by and updated_by; the
former keys become unique constraints. The tables are rebuilt and keep their rows, so that the
same steps work on PostgreSQL and SQLite.

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-27
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.schema import CreateSequence, DropSequence

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

# columns under their new names; "renamed" maps a new name to the old one
TABLES = {
    "outbox": {
        "columns": lambda: [
            sa.Column("event_id", sa.String(26), nullable=False),
            sa.Column("type", sa.String(200), nullable=False),
            sa.Column("payload", sa.Text(), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("last_error", sa.Text(), nullable=True),
        ],
        "renamed": {
            "event_id": "id",
        },
        "key": ["event_id"],
        "old_indexes": {
            "ix_outbox_unpublished": ["published_at", "id"],
        },
        "indexes": {
            "ix_outbox_unpublished": ["published_at", "event_id"],
        },
    },
    "processed_events": {
        "columns": lambda: [
            sa.Column("event_id", sa.String(64), nullable=False),
            sa.Column("consumer", sa.String(200), nullable=False),
            sa.Column("processed_at", sa.DateTime(timezone=True), nullable=False),
        ],
        "renamed": {},
        "key": ["event_id", "consumer"],
        "old_indexes": {},
        "indexes": {},
    },
}


def _copy(source: str, target: str, values: dict) -> None:
    """Copy the rows; ``values`` maps each target column to a source column or an expression."""
    # Table, not table(): only these are moved to the component schema
    names = [value for value in values.values() if isinstance(value, str)]
    old = sa.Table(source, sa.MetaData(), *[sa.Column(name) for name in names])
    new = sa.Table(target, sa.MetaData(), *[sa.Column(name) for name in values])
    selected = sa.select(*[old.c[v] if isinstance(v, str) else v for v in values.values()])
    op.execute(new.insert().from_select(list(values), selected, include_defaults=False))


def _set_aside(name: str, spec: dict, source_names: dict) -> list[str]:
    """Move the rows to ``<name>_copy``, under the new column names, and drop the table."""
    names = [column.name for column in spec["columns"]()]
    op.create_table(f"{name}_copy", *spec["columns"]())
    _copy(name, f"{name}_copy", {n: source_names.get(n, n) for n in names})
    op.drop_table(name)
    return names


def upgrade() -> None:
    postgres = op.get_bind().dialect.name == "postgresql"
    for name, spec in TABLES.items():
        names = _set_aside(name, spec, spec["renamed"])
        sequence = sa.Sequence(f"seq_{name}")
        if postgres:
            op.execute(CreateSequence(sequence))
        op.create_table(
            name,
            sa.Column(
                f"id_{name}",
                sa.BigInteger().with_variant(sa.Integer, "sqlite"),
                primary_key=True,
                autoincrement=False,  # no SERIAL: the values come from the sequence
            ),
            *spec["columns"](),
            sa.Column("created_by", sa.String(200), nullable=False),
            sa.Column("updated_by", sa.String(200), nullable=False),
            sa.UniqueConstraint(*spec["key"], name=f"uq_{name}"),
        )
        values = {n: n for n in names}
        # who wrote the existing rows was not recorded
        values["created_by"] = sa.literal("system:migration")
        values["updated_by"] = sa.literal("system:migration")
        if postgres:  # SQLite numbers the rows by itself
            values[f"id_{name}"] = sequence.next_value()
        _copy(f"{name}_copy", name, values)
        op.drop_table(f"{name}_copy")
        for index, columns in spec["indexes"].items():
            op.create_index(index, name, columns)


def downgrade() -> None:
    for name, spec in TABLES.items():
        names = _set_aside(name, spec, {})
        if op.get_bind().dialect.name == "postgresql":
            op.execute(DropSequence(sa.Sequence(f"seq_{name}")))
        old_name = lambda n, renamed=spec["renamed"]: renamed.get(n, n)  # noqa: E731
        columns = spec["columns"]()
        for column in columns:
            column.name = column.key = old_name(column.name)
        key = sa.PrimaryKeyConstraint(*[old_name(n) for n in spec["key"]])
        op.create_table(name, *columns, key)
        _copy(f"{name}_copy", name, {old_name(n): n for n in names})
        op.drop_table(f"{name}_copy")
        for index, indexed in spec["old_indexes"].items():
            op.create_index(index, name, indexed)
