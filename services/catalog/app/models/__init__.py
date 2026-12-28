"""SQLAlchemy models. Import each model here so Alembic can detect it."""

from app.models.catalog import Author, Book, BookAuthor, Genre, Publisher, book_genres

__all__ = ["Author", "Book", "BookAuthor", "Genre", "Publisher", "book_genres"]
