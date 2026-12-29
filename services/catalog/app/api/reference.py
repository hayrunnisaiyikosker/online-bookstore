"""Authors, genres and publishers share the same endpoints."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.api.deps import PageNumber, PageSize, SessionDep, require_admin
from app.core.errors import AppError
from app.models import Author, Genre, Publisher
from app.schemas.catalog import GenreBody, Named, NameBody, Page


def build_routers(resource: str, model, body_type) -> tuple[APIRouter, APIRouter]:
    public = APIRouter(prefix=f"/books/{resource}", tags=[resource])
    admin = APIRouter(
        prefix=f"/books/{resource}",
        tags=[f"admin: {resource}"],
        dependencies=[Depends(require_admin)],
    )

    def find(session, item_id):
        item = session.get(model, item_id)
        if item is None:
            raise AppError(404, "NOT_FOUND", "Record not found.")
        return item

    def save(session, message):
        try:
            session.commit()
        except IntegrityError:
            session.rollback()
            raise AppError(409, "CONFLICT", message) from None

    @public.get("", response_model=Page[Named])
    def list_items(
        session: SessionDep,
        q: Annotated[str | None, Query(max_length=100)] = None,
        page: PageNumber = 1,
        page_size: PageSize = 20,
    ):
        conditions = [model.name.icontains(q.strip(), autoescape=True)] if q else []
        total = session.scalar(select(func.count()).select_from(model).where(*conditions))
        items = session.scalars(
            select(model)
            .where(*conditions)
            .order_by(func.lower(model.name), model.id)
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
        return {"items": items, "page": page, "page_size": page_size, "total": total}

    @admin.post("", response_model=Named, status_code=201)
    def create_item(data: body_type, session: SessionDep):
        item = model(name=data.name)
        session.add(item)
        save(session, "A record with this name already exists.")
        return item

    @admin.patch("/{item_id}", response_model=Named)
    def rename_item(item_id: uuid.UUID, data: body_type, session: SessionDep):
        item = find(session, item_id)
        item.name = data.name
        save(session, "A record with this name already exists.")
        return item

    @admin.delete("/{item_id}", status_code=204)
    def delete_item(item_id: uuid.UUID, session: SessionDep) -> Response:
        session.delete(find(session, item_id))
        save(session, "This record is used by a book and cannot be deleted.")
        return Response(status_code=204)

    return public, admin


ROUTERS = [
    router
    for resource, model, body in (
        ("authors", Author, NameBody),
        ("genres", Genre, GenreBody),
        ("publishers", Publisher, NameBody),
    )
    for router in build_routers(resource, model, body)
]
