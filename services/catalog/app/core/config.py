"""Application settings, read from CATALOG_* environment variables."""

import os
from collections.abc import Mapping

from pydantic import BaseModel, ConfigDict, Field, SecretStr, ValidationError
from sqlalchemy import URL

ENV_PREFIX = "CATALOG_"


class ConfigurationError(RuntimeError):
    """Raised when required settings are missing or invalid."""


class Settings(BaseModel):
    model_config = ConfigDict(frozen=True)

    db_host: str = Field(min_length=1)
    db_port: int = Field(default=5432, ge=1, le=65535)
    db_name: str = Field(min_length=1)
    db_user: str = Field(min_length=1)
    db_password: SecretStr = Field(min_length=1)

    @property
    def database_url(self) -> URL:
        # URL.create handles special characters in the password safely.
        return URL.create(
            drivername="postgresql+psycopg",
            username=self.db_user,
            password=self.db_password.get_secret_value(),
            host=self.db_host,
            port=self.db_port,
            database=self.db_name,
        )


def load_settings(environ: Mapping[str, str] | None = None) -> Settings:
    source = os.environ if environ is None else environ
    values = {
        name: source[ENV_PREFIX + name.upper()]
        for name in Settings.model_fields
        if ENV_PREFIX + name.upper() in source
    }
    try:
        return Settings(**values)
    except ValidationError as exc:
        # Report variable names only, never their values.
        names = sorted({ENV_PREFIX + str(e["loc"][0]).upper() for e in exc.errors()})
        raise ConfigurationError(
            "Missing or invalid environment variables: " + ", ".join(names)
        ) from None
