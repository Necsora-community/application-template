"""Primary key id_user_avatars from a sequence, created_by and updated_by

The table is rebuilt, so that the same steps work on PostgreSQL and SQLite.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.schema import CreateSequence, DropSequence

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None

KEPT = ["customer_id", "subject", "content_type", "data", "updated_at"]
SEQUENCE = sa.Sequence("seq_user_avatars")


def _columns(*, key: bool = False) -> list[sa.Column]:
    return [
        sa.Column("customer_id", sa.String(64), primary_key=key, nullable=False),
        sa.Column("subject", sa.String(200), primary_key=key, nullable=False),
        sa.Column("content_type", sa.String(20), nullable=False),
        sa.Column("data", sa.LargeBinary, nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    ]


def _copy(source: str, target: str, extra: dict | None = None) -> None:
    """Copy the rows; ``extra`` maps more target columns to an expression on the source."""
    # Table, not table(): only these are moved to the component schema
    old = sa.Table(source, sa.MetaData(), *[sa.Column(name) for name in KEPT])
    values = {name: old.c[name] for name in KEPT}
    values |= {name: value(old) for name, value in (extra or {}).items()}
    new = sa.Table(target, sa.MetaData(), *[sa.Column(name) for name in values])
    selected = sa.select(*values.values())
    op.execute(new.insert().from_select(list(values), selected, include_defaults=False))


def upgrade() -> None:
    postgres = op.get_bind().dialect.name == "postgresql"
    op.create_table("user_avatars_copy", *_columns())
    _copy("user_avatars", "user_avatars_copy")
    op.drop_table("user_avatars")
    if postgres:
        op.execute(CreateSequence(SEQUENCE))
    op.create_table(
        "user_avatars",
        sa.Column(
            "id_user_avatars",
            sa.BigInteger().with_variant(sa.Integer, "sqlite"),
            primary_key=True,
            autoincrement=False,  # no SERIAL: the values come from seq_user_avatars
        ),
        *_columns(),
        sa.Column("created_by", sa.String(200), nullable=False),
        sa.Column("updated_by", sa.String(200), nullable=False),
        sa.UniqueConstraint("customer_id", "subject", name="uq_user_avatars"),
    )
    # a photo is only ever written by its own user
    extra = {
        "created_by": lambda old: old.c.subject,
        "updated_by": lambda old: old.c.subject,
    }
    if postgres:  # SQLite numbers the rows by itself
        extra["id_user_avatars"] = lambda old: SEQUENCE.next_value()
    _copy("user_avatars_copy", "user_avatars", extra)
    op.drop_table("user_avatars_copy")


def downgrade() -> None:
    op.create_table("user_avatars_copy", *_columns())
    _copy("user_avatars", "user_avatars_copy")
    op.drop_table("user_avatars")
    if op.get_bind().dialect.name == "postgresql":
        op.execute(DropSequence(SEQUENCE))
    op.create_table("user_avatars", *_columns(key=True))
    _copy("user_avatars_copy", "user_avatars")
    op.drop_table("user_avatars_copy")
