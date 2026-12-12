from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from backend.app.core.db import get_conn

from . import figures

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def dashboard(conn: Connection = Depends(get_conn)):
    return figures.build(conn)
