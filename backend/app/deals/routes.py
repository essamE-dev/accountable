from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from backend.app.core.db import get_conn

from . import service
from .schemas import DealIn, MoveIn

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("")
def list_deals(conn: Connection = Depends(get_conn)):
    return service.list_deals(conn)


@router.post("", status_code=201)
def create_deal(data: DealIn, conn: Connection = Depends(get_conn)):
    return service.create_deal(conn, data)


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Connection = Depends(get_conn)):
    return service.deal_page(conn, deal_id)


@router.put("/{deal_id}")
def update_deal(deal_id: int, data: DealIn, conn: Connection = Depends(get_conn)):
    return service.update_deal(conn, deal_id, data)


@router.patch("/{deal_id}/move")
def move_deal(deal_id: int, data: MoveIn, conn: Connection = Depends(get_conn)):
    return service.move_deal(conn, deal_id, data)


@router.get("/{deal_id}/delete-impact")
def delete_impact(deal_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Connection = Depends(get_conn)):
    service.delete_deal(conn, deal_id)
    return Response(status_code=204)
