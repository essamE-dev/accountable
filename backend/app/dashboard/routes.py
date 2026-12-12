from fastapi import APIRouter

from backend.app.core.db import Conn

from . import figures

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def dashboard(conn: Conn):
    return figures.build(conn)
