import pytest

from app.core.config import ConfigurationError, load_settings

VALID = {
    "CATALOG_DB_HOST": "localhost",
    "CATALOG_DB_NAME": "catalog",
    "CATALOG_DB_USER": "catalog_app",
    "CATALOG_DB_PASSWORD": "p@ss:/word",
}


def test_valid_configuration():
    settings = load_settings(VALID)
    assert settings.db_port == 5432
    assert settings.database_url.password == "p@ss:/word"
    assert "p@ss" not in repr(settings)


@pytest.mark.parametrize("missing", list(VALID))
def test_missing_variable_is_named(missing):
    environ = {k: v for k, v in VALID.items() if k != missing}
    with pytest.raises(ConfigurationError, match=missing):
        load_settings(environ)


@pytest.mark.parametrize("port", ["abc", "0", "70000"])
def test_invalid_port(port):
    with pytest.raises(ConfigurationError, match="CATALOG_DB_PORT"):
        load_settings({**VALID, "CATALOG_DB_PORT": port})
