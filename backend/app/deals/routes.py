from fastapi import APIRouter, Response

from backend.app.accounts.current import CurrentPerson
from backend.app.core.db import Conn

from . import service
from .schemas import DealIn, MoveIn

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("")
def list_deals(conn: Conn):
    return service.list_deals(conn)


@router.post("", status_code=201)
def create_deal(data: DealIn, conn: Conn, person: CurrentPerson):
    return service.create_deal(conn, data, person.id)


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Conn):
    return service.deal_page(conn, deal_id)


@router.put("/{deal_id}")
def update_deal(deal_id: int, data: DealIn, conn: Conn, person: CurrentPerson):
    return service.update_deal(conn, deal_id, data, person.id)


@router.patch("/{deal_id}/move")
def move_deal(deal_id: int, data: MoveIn, conn: Conn, person: CurrentPerson):
    return service.move_deal(conn, deal_id, data, person.id)


@router.get("/{deal_id}/delete-impact")
def delete_impact(deal_id: int, conn: Conn):
    return service.delete_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn):
    service.delete_deal(conn, deal_id)
    return Response(status_code=204)
