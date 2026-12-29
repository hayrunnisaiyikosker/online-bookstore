"""SQLAlchemy models. Import each model here so Alembic can detect it."""

from app.models.catalog import Author, Book, BookAuthor, Genre, Publisher, book_genres

from app.models.stock import StockOperation, StockOperationItem

__all__ = ["StockOperation", "StockOperationItem", "Author", "Book", "BookAuthor", "Genre", "Publisher", "book_genres"]
