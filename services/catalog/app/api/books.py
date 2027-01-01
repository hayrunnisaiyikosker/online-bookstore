"""Public and administrator book endpoints."""

import uuid
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response

from app.api.deps import PageNumber, PageSize, SessionDep, require_admin
from app.core.errors import AppError
from app.repositories import books as repository
from app.schemas.catalog import (
    AdminBook, BookCreate, BookDetail, BookSummary, BookUpdate, Page, Sort,
)
from app.services import books as service

router = APIRouter(prefix="/books", tags=["books"])
admin_router = APIRouter(
    prefix="/books", tags=["admin: books"], dependencies=[Depends(require_admin)]
)


def book_filters(
    q: Annotated[str | None, Query(max_length=100)] = None,
    genre_id: uuid.UUID | None = None,
    author_id: uuid.UUID | None = None,
    publisher_id: uuid.UUID | None = None,
    min_price: Annotated[Decimal | None, Query(ge=0)] = None,
    max_price: Annotated[Decimal | None, Query(ge=0)] = None,
    in_stock: bool | None = None,
    sort: Sort = Sort.newest,
    page: PageNumber = 1,
    page_size: PageSize = 20,
) -> dict:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise AppError(422, "VALIDATION_ERROR", "min_price cannot be greater than max_price.")
    return dict(locals())


Filters = Annotated[dict, Depends(book_filters)]


def _page(session, filters: dict, convert, **extra):
    books, total = repository.search_books(session, **filters, **extra)
    return {
        "items": [convert(book) for book in books],
        "page": filters["page"],
        "page_size": filters["page_size"],
        "total": total,
    }


@router.get("", response_model=Page[BookSummary])
def list_books(session: SessionDep, filters: Filters):
    return _page(session, filters, service.to_summary, is_active=True)


@router.get("/{book_id}", response_model=BookDetail)
def read_book(book_id: uuid.UUID, session: SessionDep):
    book = repository.get_book(session, book_id)
    if book is None or not book.is_active:
        raise service.not_found()
    return service.to_detail(book)


@admin_router.get("/admin", response_model=Page[AdminBook])
def admin_list_books(session: SessionDep, filters: Filters, is_active: bool | None = None):
    return _page(session, filters, service.to_admin, is_active=is_active)


@admin_router.get("/admin/{book_id}", response_model=AdminBook)
def admin_read_book(book_id: uuid.UUID, session: SessionDep):
    book = repository.get_book(session, book_id)
    if book is None:
        raise service.not_found()
    return service.to_admin(book)


@admin_router.post("", response_model=AdminBook, status_code=201)
def create_book(data: BookCreate, session: SessionDep):
    return service.to_admin(service.create_book(session, data))


@admin_router.patch("/{book_id}", response_model=AdminBook)
def update_book(book_id: uuid.UUID, data: BookUpdate, session: SessionDep):
    return service.to_admin(service.update_book(session, book_id, data))


@admin_router.delete("/{book_id}", status_code=204)
def delete_book(book_id: uuid.UUID, session: SessionDep) -> Response:
    service.deactivate_book(session, book_id)
    return Response(status_code=204)
