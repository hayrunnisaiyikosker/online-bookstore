from alembic import context
from sqlalchemy import create_engine, pool

import app.models  # noqa: F401  (registers models on Base.metadata)
from app.core.config import load_settings
from app.db.base import Base

url = load_settings().database_url

if context.is_offline_mode():
    context.configure(url=url, target_metadata=Base.metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = create_engine(
        url, poolclass=pool.NullPool, connect_args={"client_encoding": "utf8"}
    )
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            context.run_migrations()
