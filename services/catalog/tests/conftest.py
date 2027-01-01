import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.core.config import Settings, load_settings
from app.db.session import create_db_engine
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


# Tests using this database are skipped unless CATALOG_TEST_DB_NAME is set.
# The database is emptied, so its name must end with "_test".
@pytest.fixture(scope="session")
def db_engine():
    name = os.environ.get("CATALOG_TEST_DB_NAME", "")
    if not name:
        pytest.skip("CATALOG_TEST_DB_NAME is not set")
    if not name.endswith("_test"):
        pytest.fail('CATALOG_TEST_DB_NAME must end with "_test".')
    with pytest.MonkeyPatch.context() as patch:
        patch.setenv("CATALOG_DB_NAME", name)
        config = Config(str(Path(__file__).parents[1] / "alembic.ini"))
        command.downgrade(config, "base")
        command.upgrade(config, "head")
        command.check(config)  # fails if models and migrations differ
        settings = load_settings()
    engine = create_db_engine(settings)
    engine.settings = settings
    yield engine
    engine.dispose()
