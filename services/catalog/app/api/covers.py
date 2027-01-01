"""Uploaded cover images. Admins upload, anyone can view."""

import uuid

from fastapi import APIRouter, Depends, Request, Response

from app.api.deps import SessionDep, require_admin
from app.core.errors import AppError
from app.models import BookCover

router = APIRouter(prefix="/books/covers", tags=["covers"])

MAX_BYTES = 2 * 1024 * 1024


def image_type(data: bytes) -> str | None:
    """Check the file's first bytes; the client's Content-Type is not trusted."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


async def read_image(request: Request) -> bytes:
    data = bytearray()
    async for chunk in request.stream():
        data += chunk
        if len(data) > MAX_BYTES:
            raise AppError(413, "FILE_TOO_LARGE", "The image must be 2 MB or smaller.")
    return bytes(data)


@router.post("", status_code=201, dependencies=[Depends(require_admin)])
def upload_cover(session: SessionDep, data: bytes = Depends(read_image)):
    content_type = image_type(data)
    if content_type is None:
        raise AppError(415, "UNSUPPORTED_IMAGE", "Choose a JPEG, PNG or WebP image.")
    cover = BookCover(content_type=content_type, data=data)
    session.add(cover)
    session.commit()
    return {"cover_url": f"/api/books/covers/{cover.id}"}


@router.get("/{cover_id}")
def get_cover(cover_id: uuid.UUID, session: SessionDep):
    cover = session.get(BookCover, cover_id)
    if cover is None:
        raise AppError(404, "NOT_FOUND", "Cover not found.")
    return Response(cover.data, media_type=cover.content_type,
                    headers={"X-Content-Type-Options": "nosniff"})
