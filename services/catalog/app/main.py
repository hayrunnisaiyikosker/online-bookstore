"""FastAPI application entry point."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import books, reference
from app.api.health import router as health_router
from app.core.config import Settings, load_settings
from app.core.errors import register_error_handlers
from app.db.session import create_db_engine, create_session_factory


def create_app(settings: Settings | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        # Settings load at startup, so importing this module needs no environment.
        engine = create_db_engine(settings or load_settings())
        app.state.engine = engine
        app.state.session_factory = create_session_factory(engine)
        try:
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="BookNest Catalog Service", version="0.1.0", lifespan=lifespan)
    register_error_handlers(app)
    app.include_router(health_router)
    for router in (books.router, books.admin_router, *reference.ROUTERS):
        app.include_router(router, prefix="/api/v1")
    return app


app = create_app()
