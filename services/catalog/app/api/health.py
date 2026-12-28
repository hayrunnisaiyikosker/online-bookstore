from fastapi import APIRouter, Request, Response

from app.db.session import is_database_available
from app.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


# A plain "def" so the blocking database check runs in a worker thread.
@router.get("/health", response_model=HealthResponse, responses={503: {"model": HealthResponse}})
def health(request: Request, response: Response) -> HealthResponse:
    if is_database_available(request.app.state.engine):
        return HealthResponse(status="ok", database="up")
    response.status_code = 503
    return HealthResponse(status="unavailable", database="down")
