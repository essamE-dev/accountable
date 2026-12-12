from fastapi import APIRouter, Response

from backend.app.core.db import Conn

from . import service
from .schemas import ActivityIn, FollowUpIn

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", status_code=201)
def create_activity(data: ActivityIn, conn: Conn):
    return service.create_activity(conn, data)


@router.put("/{activity_id}")
def update_activity(activity_id: int, data: ActivityIn, conn: Conn):
    return service.update_activity(conn, activity_id, data)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn):
    service.delete_activity(conn, activity_id)
    return Response(status_code=204)


@router.patch("/{activity_id}/follow-up")
def set_follow_up(activity_id: int, data: FollowUpIn, conn: Conn):
    return service.set_follow_up_done(conn, activity_id, data.done)
