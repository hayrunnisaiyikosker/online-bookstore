"""Database queries for books."""

import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import Author, Book, BookAuthor, Genre
from app.schemas.catalog import Sort

LOAD_LINKS = (
    selectinload(Book.author_links).joinedload(BookAuthor.author),
    selectinload(Book.genres),
    joinedload(Book.publisher),
)

ORDERING = {
    Sort.newest: (Book.created_at.desc(),),
    Sort.title_asc: (func.lower(Book.title),),
    Sort.price_asc: (Book.price,),
    Sort.price_desc: (Book.price.desc(),),
}


def get_book(session: Session, book_id: uuid.UUID) -> Book | None:
    query = select(Book).where(Book.id == book_id).options(*LOAD_LINKS)
    return session.scalars(query.execution_options(populate_existing=True)).one_or_none()


def lock_book(session: Session, book_id: uuid.UUID) -> Book | None:
    """Lock the row until commit, so concurrent stock changes cannot be lost."""
    return session.scalars(select(Book).where(Book.id == book_id).with_for_update()).one_or_none()


def search_books(session: Session, *, q=None, genre_id=None, author_id=None,
                 publisher_id=None, min_price=None, max_price=None, in_stock=None,
                 is_active=None, sort=Sort.newest, page=1, page_size=20):
    conditions = []
    if q and q.strip():
        term = q.strip()
        matches = [
            Book.title.icontains(term, autoescape=True),
            Book.author_links.any(
                BookAuthor.author.has(Author.name.icontains(term, autoescape=True))
            ),
        ]
        isbn = term.replace("-", "").replace(" ", "")
        if isbn:
            matches.append(Book.isbn.icontains(isbn, autoescape=True))
        conditions.append(or_(*matches))
    if genre_id:
        conditions.append(Book.genres.any(Genre.id == genre_id))
    if author_id:
        conditions.append(Book.author_links.any(BookAuthor.author_id == author_id))
    if publisher_id:
        conditions.append(Book.publisher_id == publisher_id)
    if min_price is not None:
        conditions.append(Book.price >= min_price)
    if max_price is not None:
        conditions.append(Book.price <= max_price)
    if in_stock is not None:
        conditions.append(Book.stock_quantity > 0 if in_stock else Book.stock_quantity == 0)
    if is_active is not None:
        conditions.append(Book.is_active.is_(is_active))

    total = session.scalar(select(func.count()).select_from(Book).where(*conditions))
    query = (
        select(Book)
        .where(*conditions)
        .order_by(*ORDERING[sort], Book.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
        .options(*LOAD_LINKS)
    )
    return session.scalars(query).all(), total
