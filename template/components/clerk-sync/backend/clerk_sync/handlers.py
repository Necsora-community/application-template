"""What happens in Clerk when necsora-identity publishes a user event.

A handler that raises is retried by the broker, a few times: an outage of Clerk longer than
that loses the change (see the log)."""

import logging
from typing import Any

from necsora_core.events import EventBus
from sqlalchemy.orm import Session

from .clerk import Clerk

logger = logging.getLogger(__name__)

USER_CREATED = "com.necsora.necsora-identity.user.created"
USER_DEACTIVATED = "com.necsora.necsora-identity.user.deactivated"


def register(bus: EventBus, clerk: Clerk, customer: str) -> None:
    def wanted(event: dict[str, Any]) -> bool:
        if not clerk.secret_key:
            logger.warning("CLERK_SYNC_SECRET_KEY is not set: user not synchronized")
            return False
        return event.get("customerid") == customer

    @bus.handler(USER_CREATED)
    def create_account(session: Session, event: dict[str, Any]) -> None:
        if wanted(event):
            clerk.create_user(event["data"]["email"], event["data"]["displayName"])

    @bus.handler(USER_DEACTIVATED)
    def ban_account(session: Session, event: dict[str, Any]) -> None:
        if wanted(event):
            clerk.ban_user(event["data"]["email"])
