"""Stock endpoints for the Order Service. The gateway blocks them from outside."""

import uuid
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Response
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from app.api.deps import SessionDep
from app.core.errors import AppError
from app.models import Book, StockOperation, StockOperationItem

router = APIRouter(prefix="/books/stock", tags=["internal: stock"])

OrderRef = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class Item(BaseModel):
    model_config = ConfigDict(extra="forbid")
    book_id: uuid.UUID
    quantity: int = Field(ge=1, le=1000)


class RestoreBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    order_ref: OrderRef


class ReduceBody(RestoreBody):
    items: list[Item] = Field(min_length=1, max_length=100)

    @field_validator("items")
    @classmethod
    def no_duplicates(cls, items):
        if len({item.book_id for item in items}) != len(items):
            raise ValueError("each book_id may appear only once")
        return items


class ResultItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    book_id: uuid.UUID
    quantity: int
    unit_price: Decimal


class Result(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    order_ref: str
    items: list[ResultItem]


def find(session, order_ref, kind):
    return session.scalar(
        select(StockOperation).where(
            StockOperation.order_ref == order_ref, StockOperation.type == kind
        )
    )


def claim(session, order_ref, kind):
    """Record the operation; None if it already exists (also under concurrency)."""
    return session.scalar(
        insert(StockOperation)
        .values(order_ref=order_ref, type=kind)
        .on_conflict_do_nothing()
        .returning(StockOperation.id)
    )


def lock_books(session, ids):
    # Always locked in id order, so two orders cannot deadlock each other.
    query = select(Book).where(Book.id.in_(ids)).order_by(Book.id).with_for_update()
    return {book.id: book for book in session.scalars(query)}


@router.post("/reduce", response_model=Result, status_code=201)
def reduce(data: ReduceBody, session: SessionDep, response: Response):
    wanted = {item.book_id: item.quantity for item in data.items}
    operation_id = claim(session, data.order_ref, "reduce")
    if operation_id is None:
        previous = find(session, data.order_ref, "reduce")
        if {item.book_id: item.quantity for item in previous.items} != wanted:
            raise AppError(409, "CONFLICT", "This order_ref was used with different items.")
        if find(session, data.order_ref, "restore"):
            raise AppError(409, "CONFLICT", "This order was already restored.")
        response.status_code = 200
        return previous

    books = lock_books(session, wanted)
    missing = [i for i in wanted if i not in books or not books[i].is_active]
    if missing:
        raise AppError(404, "NOT_FOUND", "Book not found.", [{"book_id": i} for i in missing])
    short = [
        {"book_id": i, "requested": n, "available": books[i].stock_quantity}
        for i, n in wanted.items()
        if books[i].stock_quantity < n
    ]
    if short:
        raise AppError(409, "INSUFFICIENT_STOCK", "Not enough stock.", short)
    for book_id, quantity in wanted.items():
        books[book_id].stock_quantity -= quantity
        session.add(
            StockOperationItem(
                operation_id=operation_id, book_id=book_id,
                quantity=quantity, unit_price=books[book_id].price,
            )
        )
    session.commit()
    return find(session, data.order_ref, "reduce")


@router.post("/restore", response_model=Result, status_code=201)
def restore(data: RestoreBody, session: SessionDep, response: Response):
    reduced = find(session, data.order_ref, "reduce")
    if reduced is None:
        raise AppError(404, "NOT_FOUND", "No stock reduction for this order_ref.")
    operation_id = claim(session, data.order_ref, "restore")
    if operation_id is None:
        response.status_code = 200
        return reduced
    books = lock_books(session, [item.book_id for item in reduced.items])
    for item in reduced.items:
        books[item.book_id].stock_quantity += item.quantity
        session.add(
            StockOperationItem(
                operation_id=operation_id, book_id=item.book_id,
                quantity=item.quantity, unit_price=item.unit_price,
            )
        )
    session.commit()
    return reduced
