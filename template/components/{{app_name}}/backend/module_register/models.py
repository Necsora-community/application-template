from necsora_core.modules import RegistryTables
from necsora_core.usage import UsageTables
from sqlalchemy import Column, DateTime, LargeBinary, MetaData, String, Table

metadata = MetaData()
registry_tables = RegistryTables(metadata)  # migration 0001
usage_tables = UsageTables(metadata)  # migrations 0002 and 0003
user_avatars = Table(  # migration 0004
    "user_avatars",
    metadata,
    Column("customer_id", String(64), primary_key=True),
    Column("subject", String(200), primary_key=True),
    Column("content_type", String(20), nullable=False),
    Column("data", LargeBinary, nullable=False),
    Column("updated_at", DateTime(timezone=True), nullable=False),
)
