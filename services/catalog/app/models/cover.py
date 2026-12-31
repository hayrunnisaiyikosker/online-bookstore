from sqlalchemy import LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.catalog import CreatedAtMixin, IdMixin


class BookCover(IdMixin, CreatedAtMixin, Base):
    __tablename__ = "book_covers"

    content_type: Mapped[str] = mapped_column(String(20))
    data: Mapped[bytes] = mapped_column(LargeBinary)
