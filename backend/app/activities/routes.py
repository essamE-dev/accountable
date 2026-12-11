from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from backend.app.core.db import get_conn

from . import service
from .schemas import ActivityIn, FollowUpIn

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", status_code=201)
def create_activity(data: ActivityIn, conn: Connection = Depends(get_conn)):
    return service.create_activity(conn, data)


@router.put("/{activity_id}")
def update_activity(activity_id: int, data: ActivityIn, conn: Connection = Depends(get_conn)):
    return service.update_activity(conn, activity_id, data)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Connection = Depends(get_conn)):
    service.delete_activity(conn, activity_id)
    return Response(status_code=204)


@router.patch("/{activity_id}/follow-up")
def set_follow_up(activity_id: int, data: FollowUpIn, conn: Connection = Depends(get_conn)):
    return service.set_follow_up_done(conn, activity_id, data.done)
