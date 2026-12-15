"""Deals: list, read, create, update, move, delete and delete impact."""

from typing import Any

from sqlalchemy import Connection, and_, delete, func, insert, select, update

from backend.app.accounts import authors
from backend.app.activities import service as activities_service
from backend.app.core import clock
from backend.app.core.errors import not_found, require_row
from backend.app.core.tables import activities, contacts, deals, organizations

from . import positions, rules
from .schemas import DealIn, MoveIn


def _query():
    query = (
        select(
            *authors.columns(deals),
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .select_from(deals)
        .outerjoin(organizations, deals.c.organization_id == organizations.c.id)
        .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
    )
    return authors.with_authors(query, deals)


def pence_to_pounds(pence: int) -> float:
    return round(pence / 100, 2)


def to_api(row: Any) -> dict[str, Any]:
    deal = authors.to_api(row)
    pence = deal.pop("value_pence")
    deal["value"] = pence_to_pounds(pence)
    deal["expected_value"] = pence_to_pounds(round(pence * deal["probability"] / 100))
    deal["is_late"] = rules.is_late(deal["stage"], deal["close_date"], clock.today())
    return deal


def list_deals(conn: Connection, *conditions) -> list[dict[str, Any]]:
    query = _query().where(*conditions).order_by(deals.c.position, deals.c.id)
    return [to_api(row) for row in conn.execute(query).mappings()]


def get_deal(conn: Connection, deal_id: int) -> dict[str, Any]:
    row = conn.execute(_query().where(deals.c.id == deal_id)).mappings().first()
    if row is None:
        raise not_found("Deal")
    return to_api(row)


def deal_page(conn: Connection, deal_id: int) -> dict[str, Any]:
    deal = get_deal(conn, deal_id)
    deal["timeline"] = activities_service.deal_timeline(conn, deal_id)
    return deal


def _column(conn: Connection, stage: str, exclude_id: int | None = None) -> list[tuple[int, float]]:
    query = select(deals.c.id, deals.c.position).where(deals.c.stage == stage)
    if exclude_id is not None:
        query = query.where(deals.c.id != exclude_id)
    return [
        (row.id, row.position) for row in conn.execute(query.order_by(deals.c.position, deals.c.id))
    ]


def _top_of(conn: Connection, stage: str, exclude_id: int | None = None) -> float:
    return positions.top_position([p for _, p in _column(conn, stage, exclude_id)])


def _check_links(conn: Connection, data: DealIn) -> None:
    require_row(conn, organizations, data.organization_id, "organization_id")
    require_row(conn, contacts, data.contact_id, "contact_id")


def create_deal(conn: Connection, data: DealIn, person_id: str) -> dict[str, Any]:
    _check_links(conn, data)
    probability = (
        data.probability if data.probability is not None else rules.default_probability(data.stage)
    )
    new_id = conn.execute(
        insert(deals)
        .values(
            name=data.name,
            organization_id=data.organization_id,
            contact_id=data.contact_id,
            stage=data.stage,
            value_pence=data.value_pence,
            probability=probability,
            close_date=data.close_date,
            position=_top_of(conn, data.stage),
            created_by=person_id,
            updated_by=person_id,
        )
        .returning(deals.c.id)
    ).scalar_one()
    return get_deal(conn, new_id)


def _apply_stage_change(
    conn: Connection,
    old: dict[str, Any],
    new_stage: str,
    values: dict[str, Any],
    person_id: str,
    typed: bool = False,
) -> None:
    """Probability, close date and stage-change entry for a save that may change the stage."""
    values["probability"] = rules.probability_after_save(
        old["stage"], new_stage, old["probability"], values.get("probability"), typed
    )
    values["close_date"] = rules.close_date_after_save(
        old["stage"], new_stage, values.get("close_date", old["close_date"]), clock.today()
    )
    if new_stage != old["stage"]:
        activities_service.add_stage_change(conn, old["id"], old["stage"], new_stage, person_id)


def update_deal(conn: Connection, deal_id: int, data: DealIn, person_id: str) -> dict[str, Any]:
    old = get_deal(conn, deal_id)
    _check_links(conn, data)
    values: dict[str, Any] = {
        "name": data.name,
        "organization_id": data.organization_id,
        "contact_id": data.contact_id,
        "stage": data.stage,
        "value_pence": data.value_pence,
        "probability": data.probability,
        "close_date": data.close_date,
        "updated_by": person_id,
    }
    _apply_stage_change(conn, old, data.stage, values, person_id, data.probability_typed)
    if data.stage != old["stage"]:
        values["position"] = _top_of(conn, data.stage, exclude_id=deal_id)
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    return get_deal(conn, deal_id)


def move_deal(conn: Connection, deal_id: int, move: MoveIn, person_id: str) -> dict[str, Any]:
    """Change a card's stage and place. Never refused for a missing organization or contact."""
    old = get_deal(conn, deal_id)
    column = _column(conn, move.stage, exclude_id=deal_id)
    ids = [card_id for card_id, _ in column]
    if move.before_id in ids:
        index = ids.index(move.before_id) + 1
    elif move.after_id in ids:
        index = ids.index(move.after_id)
    else:
        index = len(ids)
    position, renumbered = positions.position_for_drop([p for _, p in column], index)
    if renumbered is not None:
        for card_id, new_position in zip(ids, renumbered, strict=True):
            # Making room isn't a change to the other cards (spec BR-17).
            conn.execute(
                update(deals)
                .where(deals.c.id == card_id)
                .values(position=new_position, updated_at=deals.c.updated_at)
            )

    values: dict[str, Any] = {"stage": move.stage, "position": position, "updated_by": person_id}
    if move.stage != old["stage"]:
        _apply_stage_change(conn, old, move.stage, values, person_id)
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    return get_deal(conn, deal_id)


def _activity_split(deal_id: int):
    on_deal = activities.c.deal_id == deal_id
    stage_changes = and_(on_deal, activities.c.type == "stage_change")
    deal_only = and_(
        on_deal, activities.c.type != "stage_change", activities.c.contact_id.is_(None)
    )
    shared = and_(
        on_deal, activities.c.type != "stage_change", activities.c.contact_id.is_not(None)
    )
    return stage_changes, deal_only, shared


def _count(conn: Connection, condition) -> int:
    return conn.execute(select(func.count()).select_from(activities).where(condition)).scalar_one()


def delete_impact(conn: Connection, deal_id: int) -> dict[str, int]:
    get_deal(conn, deal_id)
    stage_changes, deal_only, shared = _activity_split(deal_id)
    return {
        "stage_changes": _count(conn, stage_changes),
        "activities_deleted": _count(conn, deal_only),
        "activities_kept": _count(conn, shared),
    }


def delete_deal(conn: Connection, deal_id: int) -> None:
    """Delete its stage changes and deal-only activities; keep shared ones without the deal."""
    get_deal(conn, deal_id)
    stage_changes, deal_only, shared = _activity_split(deal_id)
    conn.execute(delete(activities).where(stage_changes))
    conn.execute(delete(activities).where(deal_only))
    # Losing a link isn't a change to the activity (spec BR-17).
    conn.execute(
        update(activities).where(shared).values(deal_id=None, updated_at=activities.c.updated_at)
    )
    conn.execute(delete(deals).where(deals.c.id == deal_id))
