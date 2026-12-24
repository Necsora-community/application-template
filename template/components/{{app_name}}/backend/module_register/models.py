from necsora_core.modules import RegistryTables
from necsora_core.usage import UsageTables
from sqlalchemy import MetaData

metadata = MetaData()
registry_tables = RegistryTables(metadata)  # migration 0001
usage_tables = UsageTables(metadata)  # migrations 0002 and 0003
