from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from backend.app.core.db import get_conn

from . import service
from .schemas import OrganizationIn

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("")
def list_organizations(conn: Connection = Depends(get_conn)):
    return service.list_organizations(conn)


@router.post("", status_code=201)
def create_organization(data: OrganizationIn, conn: Connection = Depends(get_conn)):
    return service.create_organization(conn, data.model_dump())


@router.get("/{organization_id}")
def get_organization(organization_id: int, conn: Connection = Depends(get_conn)):
    return service.organization_page(conn, organization_id)


@router.put("/{organization_id}")
def update_organization(organization_id: int, data: OrganizationIn, conn: Connection = Depends(get_conn)):
    return service.update_organization(conn, organization_id, data.model_dump())


@router.get("/{organization_id}/delete-impact")
def delete_impact(organization_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, conn: Connection = Depends(get_conn)):
    service.delete_organization(conn, organization_id)
    return Response(status_code=204)
