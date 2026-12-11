from datetime import date, datetime
from typing import Literal, Self

from pydantic import BaseModel, field_validator, model_validator
from pydantic_core import PydanticCustomError

from backend.app.core.errors import CONTACT_OR_DEAL
from backend.app.core.schema_types import RequiredText


class ActivityIn(BaseModel):
    type: Literal["note", "call", "email"]
    description: RequiredText
    occurred_at: datetime
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: date | None = None

    @field_validator("occurred_at")
    @classmethod
    def local_time(cls, value: datetime) -> datetime:
        # "When it happened" is a local date and time with no zone.
        if value.tzinfo is not None:
            value = value.astimezone().replace(tzinfo=None)
        return value.replace(microsecond=0)

    @model_validator(mode="after")
    def contact_or_deal(self) -> Self:
        if self.contact_id is None and self.deal_id is None:
            raise PydanticCustomError("contact_or_deal", CONTACT_OR_DEAL)
        return self


class FollowUpIn(BaseModel):
    done: bool
