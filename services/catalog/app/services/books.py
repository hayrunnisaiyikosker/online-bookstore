"""Catalog rules for creating and changing books."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Author, Book, BookAuthor, Genre, Publisher
from app.repositories import books as repository
from app.schemas.catalog import AdminBook, BookCreate, BookDetail, BookSummary, BookUpdate, Named

SCALAR_FIELDS = (
    "title", "price", "publisher_id", "isbn", "description",
    "publication_year", "cover_url", "stock_quantity", "is_active",
)


def not_found() -> AppError:
    return AppError(404, "NOT_FOUND", "Book not found.")


def _summary_fields(book: Book) -> dict:
    return {
        "id": book.id,
        "title": book.title,
        "authors": [Named.model_validate(link.author) for link in book.author_links],
        "price": book.price,
        "in_stock": book.stock_quantity > 0,
        "cover_url": book.cover_url,
    }


def _detail_fields(book: Book) -> dict:
    return _summary_fields(book) | {
        "isbn": book.isbn,
        "description": book.description,
        "publisher": Named.model_validate(book.publisher) if book.publisher else None,
        "publication_year": book.publication_year,
        "genres": sorted(
            (Named.model_validate(genre) for genre in book.genres), key=lambda g: g.name.lower()
        ),
    }


def to_summary(book: Book) -> BookSummary:
    return BookSummary(**_summary_fields(book))


def to_detail(book: Book) -> BookDetail:
    return BookDetail(**_detail_fields(book))


def to_admin(book: Book) -> AdminBook:
    return AdminBook(
        **_detail_fields(book),
        stock_quantity=book.stock_quantity,
        is_active=book.is_active,
        created_at=book.created_at,
        updated_at=book.updated_at,
    )


def _require(session: Session, model, ids: list[uuid.UUID], field: str) -> list:
    """Return the records for the ids, or report the ones that do not exist."""
    found = {row.id: row for row in session.scalars(select(model).where(model.id.in_(ids)))}
    missing = [str(i) for i in ids if i not in found]
    if missing:
        raise AppError(
            422, "VALIDATION_ERROR", f"Unknown {field}.",
            [{"location": ["body", field], "message": "Not found", "ids": missing}],
        )
    return [found[i] for i in ids]


def _apply(session: Session, book: Book, data: BookCreate | BookUpdate) -> None:
    # Only what the client sent; on create, unsent fields use the database defaults.
    sent = data.model_fields_set
    if "publisher_id" in sent and data.publisher_id:
        _require(session, Publisher, [data.publisher_id], "publisher_id")
    for field in SCALAR_FIELDS:
        if field in sent:
            setattr(book, field, getattr(data, field))
    if "author_ids" in sent:
        _require(session, Author, data.author_ids, "author_ids")
        current = {link.author_id: link for link in book.author_links}
        links = []
        for position, author_id in enumerate(data.author_ids, start=1):
            link = current.get(author_id) or BookAuthor(author_id=author_id)
            link.position = position
            links.append(link)
        book.author_links = links
    if "genre_ids" in sent:
        book.genres = _require(session, Genre, data.genre_ids, "genre_ids")


def _save(session: Session) -> None:
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise AppError(
            409, "CONFLICT", "The book conflicts with existing data (is the ISBN already used?)."
        ) from None


def create_book(session: Session, data: BookCreate) -> Book:
    book = Book()
    with session.no_autoflush:
        _apply(session, book, data)
    session.add(book)
    _save(session)
    return repository.get_book(session, book.id)


def update_book(session: Session, book_id: uuid.UUID, data: BookUpdate) -> Book:
    book = repository.lock_book(session, book_id)
    if book is None:
        raise not_found()
    if data.stock_quantity is not None and book.stock_quantity != data.expected_stock_quantity:
        raise AppError(
            409, "CONFLICT", "Stock has changed. Reload the book and try again.",
            [{"current_stock_quantity": book.stock_quantity}],
        )
    with session.no_autoflush:
        _apply(session, book, data)
    book.updated_at = func.now()
    _save(session)
    return repository.get_book(session, book_id)


def deactivate_book(session: Session, book_id: uuid.UUID) -> None:
    book = repository.lock_book(session, book_id)
    if book is None:
        raise not_found()
    book.is_active = False
    session.commit()
