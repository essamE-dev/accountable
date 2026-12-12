"""Stage rules for deals: probability, close date, lateness and stage-change text."""

from datetime import date

STAGES = ("new", "qualified", "proposal", "negotiation", "won", "lost")
OPEN_STAGES = ("new", "qualified", "proposal", "negotiation")
CLOSED_STAGES = ("won", "lost")
STAGE_NAMES = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}
DEFAULT_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}


def default_probability(stage: str) -> int:
    return DEFAULT_PROBABILITY[stage]


def probability_after_save(
    old_stage: str, new_stage: str, stored: int, submitted: int | None, typed: bool = False
) -> int:
    """Probability to save.

    When the stage changes, the new stage's default wins, unless the caller says the
    sent value was typed by hand (the form lets you type over the default after
    picking a stage). When the stage stays, a sent value wins, else the stored one.
    """
    if new_stage != old_stage:
        if typed and submitted is not None:
            return submitted
        return default_probability(new_stage)
    return stored if submitted is None else submitted


def close_date_after_save(old_stage: str, new_stage: str, close_date: date, today: date) -> date:
    """Moving to Won or Lost sets a future close date to today. A past date is kept."""
    if new_stage != old_stage and new_stage in CLOSED_STAGES and close_date > today:
        return today
    return close_date


def is_late(stage: str, close_date: date, today: date) -> bool:
    return stage in OPEN_STAGES and close_date < today


def stage_change_text(from_stage: str, to_stage: str) -> str:
    return f"Moved from {STAGE_NAMES[from_stage]} to {STAGE_NAMES[to_stage]}"
