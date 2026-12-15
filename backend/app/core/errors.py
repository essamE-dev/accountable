"""Field errors in one shape for the frontend: 422 with {"errors": {field: message}}."""

from fastapi import HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import Connection, Table, select

# The same messages live in the frontend's Zod schemas.
FIELD_MESSAGES = {
    "name": "Enter a name",
    "email": "Enter an email address, like name@company.com",
    "website": "Enter a web address, like acme.com",
    "organization_id": "Pick an organization",
    "contact_id": "Pick a main contact",
    "status": "Pick a status",
    "stage": "Pick a stage",
    "value": "Enter a value from £0 to £1,000,000,000",
    "probability": "Enter a probability from 0 to 100",
    "close_date": "Pick a close date",
    "type": "Pick note, call or email",
    "description": "Enter a description",
    "occurred_at": "Pick when it happened",
    "follow_up_date": "Pick a valid date",
    "deal_id": "Pick a deal",
}
CONTACT_OR_DEAL = "Pick a contact or a deal"


class FieldError(Exception):
    def __init__(self, errors: dict[str, str]):
        self.errors = errors


def field_error(field: str, message: str | None = None) -> FieldError:
    return FieldError({field: message or FIELD_MESSAGES[field]})


def not_found(what: str) -> HTTPException:
    return HTTPException(status_code=404, detail=f"{what} not found")


def require_row(conn: Connection, table: Table, record_id: int | None, field: str) -> None:
    """Raise a field error when record_id doesn't point at a row of table."""
    if record_id is None:
        raise field_error(field)
    if conn.execute(select(table.c.id).where(table.c.id == record_id)).first() is None:
        raise field_error(field)


async def validation_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    errors: dict[str, str] = {}
    for err in exc.errors():
        loc = [part for part in err.get("loc", ()) if part != "body"]
        if err.get("type") == "contact_or_deal":
            errors.setdefault("contact_id", CONTACT_OR_DEAL)
            continue
        field = str(loc[0]) if loc else "form"
        errors.setdefault(field, FIELD_MESSAGES.get(field, err.get("msg", "Check this field")))
    return JSONResponse(status_code=422, content={"errors": errors})


async def field_error_handler(_request: Request, exc: FieldError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"errors": exc.errors})
