"""SQLAlchemy models. Import each model here so Alembic can detect it."""

from app.models.catalog import Author, Book, BookAuthor, Genre, Publisher, book_genres

from app.models.stock import StockOperation, StockOperationItem

from app.models.review import Review

from app.models.cover import BookCover

__all__ = ["BookCover", "Review", "StockOperation", "StockOperationItem", "Author", "Book", "BookAuthor", "Genre", "Publisher", "book_genres"]
