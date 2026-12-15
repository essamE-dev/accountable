from fastapi import APIRouter

from backend.app.core.db import Conn

from . import service

router = APIRouter(prefix="/search", tags=["search"])


@router.get("")
def search(conn: Conn, q: str = ""):
    return service.search(conn, q)
