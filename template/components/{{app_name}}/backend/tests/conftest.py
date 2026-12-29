import pytest
from database import db_url  # noqa: F401
from fastapi.testclient import TestClient
from necsora_core.testing import LocalIssuer

from module_register import COMPONENT
from module_register.main import build_app
from module_register.settings import Settings


@pytest.fixture
def issuer():
    return LocalIssuer(audience=COMPONENT)


@pytest.fixture
def client(db_url, issuer):  # noqa: F811
    app = build_app(
        Settings(
            _env_file=None,
            db_url=db_url,
            auth_mode="oidc",
            oidc_issuer_url="https://issuer.test",
            oidc_audience=COMPONENT,
        )
    )
    issuer.install(app)
    with TestClient(app) as test_client:
        test_client.db_url = db_url
        yield test_client
