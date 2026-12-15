from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.exceptions import RequestValidationError

from backend.app import web
from backend.app.accounts import routes as accounts
from backend.app.accounts.current import current_person
from backend.app.accounts.tokens import LocalTokens, SupabaseTokens
from backend.app.activities.routes import router as activities_router
from backend.app.contacts.routes import router as contacts_router
from backend.app.core import config
from backend.app.core.errors import FieldError, field_error_handler, validation_handler
from backend.app.core.migrate import migrate
from backend.app.dashboard.routes import router as dashboard_router
from backend.app.deals.routes import router as deals_router
from backend.app.organizations.routes import router as organizations_router
from backend.app.search.routes import router as search_router
from backend.app.seed.run import fill_with_sample_data

API = "/api"


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    # A new database starts with the sample data (spec SD-3).
    migrate(fill_new_database=fill_with_sample_data)
    yield


def health() -> dict[str, str]:
    return {"status": "ok"}


def create_app() -> FastAPI:
    """The app for the current settings. Stops here if any are missing (spec CMD-5)."""
    settings = config.load()
    app = FastAPI(
        title="Accountable",
        lifespan=lifespan,
        docs_url="/docs" if settings.local else None,
        redoc_url=None,
        openapi_url="/openapi.json" if settings.local else None,
        exception_handlers={
            RequestValidationError: validation_handler,
            FieldError: field_error_handler,
        },
    )
    app.state.tokens = LocalTokens() if settings.local else SupabaseTokens(settings.supabase_url)

    # Asking for the person here means a new route can't forget to (spec BR-15).
    for router in (
        accounts.router,
        organizations_router,
        contacts_router,
        deals_router,
        activities_router,
        dashboard_router,
        search_router,
    ):
        app.include_router(router, prefix=API, dependencies=[Depends(current_person)])

    # The only routes that answer without a signed-in person.
    app.get(f"{API}/health")(health)
    app.include_router(accounts.open_router, prefix=API)
    if settings.local:
        app.include_router(accounts.local_router, prefix=API)
    else:
        # Last, because it answers every address that isn't taken. In local mode Vite does this.
        app.mount("/", web.Frontend(directory=web.BUILT_FRONTEND))
    return app
