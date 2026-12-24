"""The two calls to the Clerk Backend API that the synchronization needs."""

import json
import urllib.parse
import urllib.request
from typing import Any


class Clerk:
    def __init__(self, api_url: str, secret_key: str, timeout: float = 10.0) -> None:
        self.api_url = api_url.rstrip("/")
        self.secret_key = secret_key
        self.timeout = timeout

    def _call(self, method: str, path: str, body: dict[str, Any] | None = None) -> Any:
        request = urllib.request.Request(  # noqa: S310
            f"{self.api_url}{path}",
            data=None if body is None else json.dumps(body).encode(),
            method=method,
            headers={
                "Authorization": f"Bearer {self.secret_key}",
                "Content-Type": "application/json",
                # the default of urllib is refused in front of the Clerk API
                "User-Agent": "necsora-clerk-sync",
            },
        )
        with urllib.request.urlopen(request, timeout=self.timeout) as response:  # noqa: S310
            return json.load(response)

    def find_user(self, email: str) -> str | None:
        users = self._call("GET", "/users?" + urllib.parse.urlencode({"email_address": email}))
        return users[0]["id"] if users else None

    def create_user(self, email: str, display_name: str) -> None:
        """An account without a password: the person signs in with the code sent by email."""
        if self.find_user(email):
            return
        first, _, last = display_name.partition(" ")
        body = {"email_address": [email], "first_name": first, "skip_password_requirement": True}
        if last:
            body["last_name"] = last
        self._call("POST", "/users", body)

    def ban_user(self, email: str) -> None:
        if user_id := self.find_user(email):
            self._call("POST", f"/users/{urllib.parse.quote(user_id, safe='')}/ban")
