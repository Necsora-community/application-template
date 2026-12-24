from necsora_core.events import EventTables
from sqlalchemy import MetaData

metadata = MetaData()
event_tables = EventTables(metadata)  # migration 0001
