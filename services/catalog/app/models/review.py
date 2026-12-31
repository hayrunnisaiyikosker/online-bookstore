import uuid

from sqlalchemy import CheckConstraint, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.catalog import CreatedAtMixin, IdMixin


class Review(IdMixin, CreatedAtMixin, Base):
    __tablename__ = "reviews"

    book_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("books.id", ondelete="CASCADE"))
    user_id: Mapped[str] = mapped_column(String(100))
    author_name: Mapped[str] = mapped_column(String(60))
    rating: Mapped[int]
    comment: Mapped[str] = mapped_column(String(1000))

    __table_args__ = (
        UniqueConstraint("book_id", "user_id"),
        CheckConstraint("rating BETWEEN 1 AND 5", name="rating_range"),
    )
