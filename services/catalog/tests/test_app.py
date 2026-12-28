import pytest
from fastapi.testclient import TestClient

from app.core.config import ConfigurationError
from app.core.errors import AppError
from app.main import create_app


def test_startup_prepares_database_objects(client):
    assert client.app.state.engine.url.drivername == "postgresql+psycopg"
    assert client.app.state.session_factory is not None


def test_startup_fails_without_configuration(monkeypatch):
    for name in ("HOST", "PORT", "NAME", "USER", "PASSWORD"):
        monkeypatch.delenv(f"CATALOG_DB_{name}", raising=False)
    with pytest.raises(ConfigurationError):
        with TestClient(create_app()):
            pass


def test_swagger_is_available(client):
    assert client.get("/docs").status_code == 200
    assert "/health" in client.get("/openapi.json").json()["paths"]


def test_unknown_route_uses_error_format(client):
    response = client.get("/missing")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


def test_error_handlers(client):
    def controlled():
        raise AppError(409, "CONFLICT", "Already exists.")

    def unexpected():
        raise ValueError("secret internal detail")

    def typed(number: int):
        return number

    client.app.add_api_route("/controlled", controlled)
    client.app.add_api_route("/unexpected", unexpected)
    client.app.add_api_route("/typed", typed)

    assert client.get("/controlled").status_code == 409

    failed = client.get("/unexpected")
    assert failed.status_code == 500
    assert "secret" not in failed.text

    invalid = client.get("/typed", params={"number": "abc"})
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "VALIDATION_ERROR"
