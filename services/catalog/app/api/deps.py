"""Shared request dependencies."""

from typing import Annotated

from fastapi import Depends, Header, Query
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.db.session import get_session

SessionDep = Annotated[Session, Depends(get_session)]
PageNumber = Annotated[int, Query(ge=1, le=100_000)]
PageSize = Annotated[int, Query(ge=1, le=100)]

# To be confirmed with the API Gateway owner.
ADMIN_ROLE = "admin"


def require_admin(
    x_user_id: Annotated[str | None, Header()] = None,
    x_user_role: Annotated[str | None, Header()] = None,
) -> None:
    """Trust the identity headers set by the API Gateway.

    The gateway must verify the JWT and remove these headers from client
    requests. This service must not be reachable directly by clients.
    """
    if not x_user_id or not x_user_role:
        raise AppError(401, "UNAUTHENTICATED", "Authentication is required.")
    if x_user_role != ADMIN_ROLE:
        raise AppError(403, "FORBIDDEN", "Administrator role is required.")
