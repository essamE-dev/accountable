from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from backend.app.core.db import get_conn
from backend.app.core.tables import contacts

from . import service
from .schemas import ContactIn, Status

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("")
def list_contacts(status: Status | None = None, conn: Connection = Depends(get_conn)):
    conditions = [contacts.c.status == status] if status else []
    return service.list_contacts(conn, *conditions)


@router.post("", status_code=201)
def create_contact(data: ContactIn, conn: Connection = Depends(get_conn)):
    return service.create_contact(conn, data)


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn: Connection = Depends(get_conn)):
    return service.contact_page(conn, contact_id)


@router.put("/{contact_id}")
def update_contact(contact_id: int, data: ContactIn, conn: Connection = Depends(get_conn)):
    return service.update_contact(conn, contact_id, data)


@router.get("/{contact_id}/delete-impact")
def delete_impact(contact_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Connection = Depends(get_conn)):
    service.delete_contact(conn, contact_id)
    return Response(status_code=204)
