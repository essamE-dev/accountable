from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError

from backend.app.activities.routes import router as activities_router
from backend.app.contacts.routes import router as contacts_router
from backend.app.core import db
from backend.app.core.errors import FieldError, field_error_handler, validation_handler
from backend.app.dashboard.routes import router as dashboard_router
from backend.app.deals.routes import router as deals_router
from backend.app.organizations.routes import router as organizations_router
from backend.app.seed.run import reset_to_sample_data


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    # A new database starts with the sample data (spec SD-3).
    if db.database_exists():
        db.create_tables()
    else:
        reset_to_sample_data()
    yield


app = FastAPI(
    title="Accountable",
    lifespan=lifespan,
    exception_handlers={
        RequestValidationError: validation_handler,
        FieldError: field_error_handler,
    },
)

for router in (
    organizations_router,
    contacts_router,
    deals_router,
    activities_router,
    dashboard_router,
):
    app.include_router(router, prefix="/api")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
