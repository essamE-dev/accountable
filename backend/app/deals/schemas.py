from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from typing import Literal

from pydantic import BaseModel, Field

from backend.app.core.schema_types import RequiredText

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
MAX_VALUE = 1_000_000_000  # dollars; keeps cents well inside SQLite's 64-bit integer


class DealIn(BaseModel):
    name: RequiredText
    organization_id: int
    contact_id: int
    stage: Stage
    value: Decimal = Field(ge=0, le=MAX_VALUE)
    probability: int | None = Field(default=None, ge=0, le=100)
    # True when the probability was typed by hand, so a stage change keeps it (spec BR-1).
    probability_typed: bool = False
    close_date: date

    @property
    def value_cents(self) -> int:
        return int((self.value * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))


class MoveIn(BaseModel):
    stage: Stage
    before_id: int | None = None  # the card that will sit just above
    after_id: int | None = None  # the card that will sit just below
