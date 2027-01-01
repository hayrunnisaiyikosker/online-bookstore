"""Stock changes made for orders, kept so repeats are safe and restores are exact."""

import uuid
from decimal import Decimal

from sqlalchemy import CheckConstraint, ForeignKey, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.catalog import CreatedAtMixin, IdMixin


class StockOperationItem(Base):
    __tablename__ = "stock_operation_items"

    operation_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("stock_operations.id", ondelete="CASCADE"), primary_key=True
    )
    book_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("books.id", ondelete="RESTRICT"), primary_key=True
    )
    quantity: Mapped[int]
    unit_price: Mapped[Decimal] = mapped_column(Numeric(10, 2))

    __table_args__ = (CheckConstraint("quantity > 0", name="quantity_positive"),)


class StockOperation(IdMixin, CreatedAtMixin, Base):
    __tablename__ = "stock_operations"

    order_ref: Mapped[str] = mapped_column(String(100))
    type: Mapped[str] = mapped_column(String(10))

    items: Mapped[list[StockOperationItem]] = relationship(order_by=StockOperationItem.book_id)

    __table_args__ = (
        UniqueConstraint("order_ref", "type"),
        CheckConstraint("type IN ('reduce', 'restore')", name="type_valid"),
    )
