from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.app.accounts import local
from backend.app.accounts.current import CurrentPerson
from backend.app.accounts.people import initials
from backend.app.core import config
from backend.app.seed.names import TEAMMATES

# Used before signing in, so these two ask for no token (spec BR-15).
open_router = APIRouter(tags=["accounts"])
# Added in local mode only, so outside it this route doesn't exist.
local_router = APIRouter(tags=["accounts"])
router = APIRouter(tags=["accounts"])


class LocalSignIn(BaseModel):
    email: str
    password: str


@open_router.get("/config")
def sign_in_config() -> dict[str, bool | str]:
    """What the sign-in screen needs. Never the database's address (spec API-11)."""
    settings = config.load()
    if settings.local:
        details = {"email": TEAMMATES[0]["email"], "password": local.LOCAL_PASSWORD}
        return {"local": True, **details}
    return {
        "local": False,
        "supabase_url": settings.supabase_url,
        "publishable_key": settings.publishable_key,
    }


@local_router.post("/local-sign-in")
def local_sign_in(data: LocalSignIn) -> dict[str, str]:
    token = local.sign_in(data.email, data.password)
    if token is None:
        raise HTTPException(401, "That email and password don't match an account")
    return {"token": token}


@router.get("/me")
def me(person: CurrentPerson) -> dict[str, str | None]:
    return {
        "id": person.id,
        "name": person.name,
        "email": person.email,
        "initials": initials(person.name, person.email),
    }
