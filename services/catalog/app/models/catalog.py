"""Catalog tables: books, authors, genres, publishers and their links."""

import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    SmallInteger,
    String,
    Table,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class IdMixin:
    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, server_default=text("gen_random_uuid()")
    )


class CreatedAtMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


book_genres = Table(
    "book_genres",
    Base.metadata,
    Column("book_id", ForeignKey("books.id", ondelete="CASCADE"), primary_key=True),
    Column(
        "genre_id", ForeignKey("genres.id", ondelete="RESTRICT"), primary_key=True, index=True
    ),
)


class Author(IdMixin, CreatedAtMixin, Base):
    __tablename__ = "authors"

    name: Mapped[str] = mapped_column(String(200))

    __table_args__ = (CheckConstraint("btrim(name) <> ''", name="name_not_blank"),)


class Genre(IdMixin, CreatedAtMixin, Base):
    __tablename__ = "genres"

    name: Mapped[str] = mapped_column(String(100))

    __table_args__ = (CheckConstraint("btrim(name) <> ''", name="name_not_blank"),)


class Publisher(IdMixin, CreatedAtMixin, Base):
    __tablename__ = "publishers"

    name: Mapped[str] = mapped_column(String(200))

    __table_args__ = (CheckConstraint("btrim(name) <> ''", name="name_not_blank"),)


# Case-insensitive uniqueness: "Poetry" and "poetry" are the same genre.
Index("uq_genres_name_lower", func.lower(Genre.name), unique=True)
Index("uq_publishers_name_lower", func.lower(Publisher.name), unique=True)


class BookAuthor(Base):
    """Link between a book and an author, keeping the author order."""

    __tablename__ = "book_authors"

    book_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("books.id", ondelete="CASCADE"), primary_key=True
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("authors.id", ondelete="RESTRICT"), primary_key=True, index=True
    )
    position: Mapped[int] = mapped_column(SmallInteger, server_default=text("1"))

    author: Mapped[Author] = relationship()


class Book(IdMixin, CreatedAtMixin, Base):
    __tablename__ = "books"

    title: Mapped[str] = mapped_column(String(300))
    isbn: Mapped[str | None] = mapped_column(String(13), unique=True)
    description: Mapped[str | None] = mapped_column(Text)
    publisher_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("publishers.id", ondelete="RESTRICT"), index=True
    )
    publication_year: Mapped[int | None] = mapped_column(SmallInteger)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    stock_quantity: Mapped[int] = mapped_column(server_default=text("0"))
    cover_url: Mapped[str | None] = mapped_column(Text)
    # Books are deactivated instead of deleted.
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    publisher: Mapped[Publisher | None] = relationship()
    author_links: Mapped[list[BookAuthor]] = relationship(
        cascade="all, delete-orphan", order_by=BookAuthor.position
    )
    genres: Mapped[list[Genre]] = relationship(secondary=book_genres)

    __table_args__ = (
        CheckConstraint("btrim(title) <> ''", name="title_not_blank"),
        CheckConstraint("price >= 0", name="price_not_negative"),
        CheckConstraint("stock_quantity >= 0", name="stock_not_negative"),
    )
