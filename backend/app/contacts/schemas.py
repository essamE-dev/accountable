from typing import Literal

from pydantic import BaseModel, EmailStr

from backend.app.core.schema_types import OptionalText, RequiredText

Status = Literal["lead", "qualified", "customer"]


class ContactIn(BaseModel):
    name: RequiredText
    email: EmailStr
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int
    status: Status
