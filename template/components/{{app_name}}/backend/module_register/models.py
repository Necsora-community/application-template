from necsora_core.modules import RegistryTables
from necsora_core.usage import UsageTables
from sqlalchemy import (
    BigInteger,
    Column,
    DateTime,
    Integer,
    LargeBinary,
    MetaData,
    Sequence,
    String,
    Table,
    UniqueConstraint,
)

metadata = MetaData()
registry_tables = RegistryTables(metadata)  # migration 0001
usage_tables = UsageTables(metadata)  # migrations 0002 and 0003
user_avatars = Table(  # migrations 0004 and 0005
    "user_avatars",
    metadata,
    Column(
        "id_user_avatars",
        BigInteger().with_variant(Integer, "sqlite"),
        Sequence("seq_user_avatars"),
        primary_key=True,
    ),
    Column("customer_id", String(64), nullable=False),
    Column("subject", String(200), nullable=False),
    Column("content_type", String(20), nullable=False),
    Column("data", LargeBinary, nullable=False),
    Column("updated_at", DateTime(timezone=True), nullable=False),
    Column("created_by", String(200), nullable=False),
    Column("updated_by", String(200), nullable=False),
    UniqueConstraint("customer_id", "subject", name="uq_user_avatars"),
)
