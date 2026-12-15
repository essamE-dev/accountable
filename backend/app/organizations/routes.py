from fastapi import APIRouter, Response

from backend.app.accounts.current import CurrentPerson
from backend.app.core.db import Conn

from . import service
from .schemas import OrganizationIn

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("")
def list_organizations(conn: Conn):
    return service.list_organizations(conn)


@router.post("", status_code=201)
def create_organization(data: OrganizationIn, conn: Conn, person: CurrentPerson):
    return service.create_organization(conn, data.model_dump(), person.id)


@router.get("/{organization_id}")
def get_organization(organization_id: int, conn: Conn):
    return service.organization_page(conn, organization_id)


@router.put("/{organization_id}")
def update_organization(
    organization_id: int, data: OrganizationIn, conn: Conn, person: CurrentPerson
):
    return service.update_organization(conn, organization_id, data.model_dump(), person.id)


@router.get("/{organization_id}/delete-impact")
def delete_impact(organization_id: int, conn: Conn):
    return service.delete_impact(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, conn: Conn):
    service.delete_organization(conn, organization_id)
    return Response(status_code=204)
