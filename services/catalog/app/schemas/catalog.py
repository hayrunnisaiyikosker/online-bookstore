"""Request and response shapes for the catalog API."""

import re
import uuid
from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from typing import Annotated, Generic, TypeVar

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    HttpUrl,
    StringConstraints,
    TypeAdapter,
    model_validator,
)

T = TypeVar("T")


def _clean_isbn(value):
    if isinstance(value, str):
        return value.replace("-", "").replace(" ", "").upper() or None
    return value


def _http_url(value: str) -> str:
    TypeAdapter(HttpUrl).validate_python(value)
    return value


def _no_duplicates(values: list[uuid.UUID]) -> list[uuid.UUID]:
    if len(values) != len(set(values)):
        raise ValueError("must not contain duplicates")
    return values


UPLOADED_COVER = re.compile(r"/api/books/covers/[0-9a-f-]{36}")


def _cover_url(value: str) -> str:
    return value if UPLOADED_COVER.fullmatch(value) else _http_url(value)


Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
ShortName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Isbn = Annotated[
    Annotated[str, StringConstraints(pattern=r"^(\d{9}[\dX]|\d{13})$")] | None,
    BeforeValidator(_clean_isbn),
]
Price = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]
Stock = Annotated[int, Field(ge=0, le=1_000_000)]
Year = Annotated[int, Field(ge=1, le=2100)]
CoverUrl = Annotated[str, Field(max_length=2000), AfterValidator(_cover_url)]
AuthorIds = Annotated[list[uuid.UUID], Field(min_length=1), AfterValidator(_no_duplicates)]
GenreIds = Annotated[list[uuid.UUID], AfterValidator(_no_duplicates)]


class Sort(StrEnum):
    newest = "newest"
    title_asc = "title_asc"
    price_asc = "price_asc"
    price_desc = "price_desc"


class Request(BaseModel):
    model_config = ConfigDict(extra="forbid")


class NameBody(Request):
    name: Name


class GenreBody(Request):
    name: ShortName


class BookCreate(Request):
    title: Title
    author_ids: AuthorIds
    price: Price
    genre_ids: GenreIds = []
    publisher_id: uuid.UUID | None = None
    isbn: Isbn = None
    description: str | None = Field(default=None, max_length=10_000)
    publication_year: Year | None = None
    cover_url: CoverUrl | None = None
    stock_quantity: Stock = 0


class BookUpdate(Request):
    """Partial update: only the fields that are sent are changed."""

    title: Title | None = None
    author_ids: AuthorIds | None = None
    price: Price | None = None
    genre_ids: GenreIds | None = None
    publisher_id: uuid.UUID | None = None
    isbn: Isbn = None
    description: str | None = Field(default=None, max_length=10_000)
    publication_year: Year | None = None
    cover_url: CoverUrl | None = None
    stock_quantity: Stock | None = None
    expected_stock_quantity: Stock | None = None
    is_active: bool | None = None

    @model_validator(mode="after")
    def check_fields(self):
        required = ("title", "author_ids", "price", "genre_ids", "stock_quantity", "is_active")
        for field in required:
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        if self.stock_quantity is not None and self.expected_stock_quantity is None:
            raise ValueError("expected_stock_quantity is required to change stock_quantity")
        return self


class Named(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str


class BookSummary(BaseModel):
    id: uuid.UUID
    title: str
    authors: list[Named]
    price: Decimal
    in_stock: bool
    cover_url: str | None


class BookDetail(BookSummary):
    isbn: str | None
    description: str | None
    publisher: Named | None
    publication_year: int | None
    genres: list[Named]


class AdminBook(BookDetail):
    stock_quantity: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class Page(BaseModel, Generic[T]):
    items: list[T]
    page: int
    page_size: int
    total: int
