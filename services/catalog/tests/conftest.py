import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def settings() -> Settings:
    # Port 1 has no database, so tests never reach a real one.
    return Settings(
        db_host="127.0.0.1", db_port=1, db_name="test", db_user="test", db_password="test"
    )


@pytest.fixture
def client(settings):
    with TestClient(create_app(settings), raise_server_exceptions=False) as test_client:
        yield test_client
