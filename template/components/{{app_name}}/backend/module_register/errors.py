from fastapi import Request
from fastapi.responses import JSONResponse
from necsora_core.errors import problem_response


async def invalid_value(request: Request, _exc: Exception) -> JSONResponse:
    """A value PostgreSQL cannot store (a NUL character, for one) is the caller's mistake."""
    detail = "The request contains a value that cannot be stored"
    return problem_response(request, 422, "validation-error", "Invalid data", detail)
