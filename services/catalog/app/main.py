"""FastAPI application entry point."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import books, covers, reference, reviews, stock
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
    # Fixed paths come first, so "/books/{book_id}" does not capture them.
    for router in (*reference.ROUTERS, stock.router, reviews.router, covers.router, books.admin_router, books.router):
        app.include_router(router)
    return app


app = create_app()
