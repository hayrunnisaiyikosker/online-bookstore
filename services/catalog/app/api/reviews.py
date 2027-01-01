"""Book reviews. Anyone can read; writing needs the gateway's X-User-Id header."""

import uuid
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Header
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import SessionDep
from app.core.errors import AppError
from app.models import Book, Review
from app.services import books as book_service

router = APIRouter(prefix="/books/{book_id}/reviews", tags=["reviews"])


def text(low: int, high: int):
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=low, max_length=high)]


class ReviewBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    author_name: text(2, 60)
    rating: int = Field(ge=1, le=5)
    comment: text(3, 1000)


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    author_name: str
    rating: int
    comment: str
    created_at: datetime


def require_book(session, book_id):
    book = session.get(Book, book_id)
    if book is None or not book.is_active:
        raise book_service.not_found()


@router.get("", response_model=list[ReviewOut])
def list_reviews(book_id: uuid.UUID, session: SessionDep):
    require_book(session, book_id)
    query = select(Review).where(Review.book_id == book_id)
    return session.scalars(query.order_by(Review.created_at.desc()).limit(100)).all()


@router.post("", response_model=ReviewOut, status_code=201)
def add_review(
    book_id: uuid.UUID,
    data: ReviewBody,
    session: SessionDep,
    x_user_id: Annotated[str | None, Header(max_length=100)] = None,
):
    if not x_user_id:
        raise AppError(401, "UNAUTHENTICATED", "Log in to write a review.")
    require_book(session, book_id)
    review = Review(book_id=book_id, user_id=x_user_id, **data.model_dump())
    session.add(review)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise AppError(409, "CONFLICT", "You have already reviewed this book.") from None
    return review
