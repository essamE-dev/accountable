from datetime import date

import pytest

from backend.app.deals import positions, rules

TODAY = date(2026, 12, 9)


@pytest.mark.parametrize(
    ("stage", "expected"),
    [
        ("new", 10),
        ("qualified", 25),
        ("proposal", 50),
        ("negotiation", 75),
        ("won", 100),
        ("lost", 0),
    ],
)
def test_new_deal_takes_its_stage_probability(stage, expected):
    assert rules.default_probability(stage) == expected


def test_changing_stage_resets_probability_to_new_default():
    assert rules.probability_after_save("proposal", "negotiation", stored=50, submitted=None) == 75


def test_probability_set_by_hand_is_kept_when_stage_stays():
    assert rules.probability_after_save("proposal", "proposal", stored=40, submitted=None) == 40
    assert rules.probability_after_save("proposal", "proposal", stored=50, submitted=40) == 40


def test_probability_set_by_hand_is_replaced_when_stage_changes():
    # A value sent back without being typed (a round-tripped record) gets the new stage's default.
    assert rules.probability_after_save("proposal", "negotiation", stored=40, submitted=40) == 75
    assert rules.probability_after_save("proposal", "negotiation", stored=50, submitted=60) == 75


def test_probability_typed_over_after_picking_a_new_stage_is_kept():
    assert (
        rules.probability_after_save("proposal", "negotiation", stored=50, submitted=60, typed=True)
        == 60
    )


def test_typed_probability_equal_to_the_old_one_is_kept_on_a_stage_change():
    # Review finding 2: Qualified 25% -> Proposal, then typing 25 again, must save 25.
    assert (
        rules.probability_after_save("qualified", "proposal", stored=25, submitted=25, typed=True)
        == 25
    )


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_moving_to_won_or_lost_sets_future_close_date_to_today(stage):
    assert rules.close_date_after_save("negotiation", stage, date(2027, 2, 1), TODAY) == TODAY


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_moving_to_won_or_lost_keeps_a_past_close_date(stage):
    assert rules.close_date_after_save("negotiation", stage, date(2026, 11, 2), TODAY) == date(
        2026, 11, 2
    )


def test_close_date_is_left_alone_when_stage_does_not_change():
    assert rules.close_date_after_save("won", "won", date(2027, 2, 1), TODAY) == date(2027, 2, 1)


def test_open_deal_with_close_date_before_today_is_late():
    assert rules.is_late("proposal", date(2026, 12, 8), TODAY) is True


def test_open_deal_closing_today_or_later_is_not_late():
    assert rules.is_late("proposal", TODAY, TODAY) is False
    assert rules.is_late("new", date(2027, 1, 1), TODAY) is False


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_won_and_lost_deals_are_never_late(stage):
    assert rules.is_late(stage, date(2026, 1, 1), TODAY) is False


def test_deal_moved_from_won_back_to_open_keeps_its_date_and_can_be_late():
    closed_on = rules.close_date_after_save("negotiation", "won", date(2026, 12, 1), TODAY)
    reopened = rules.close_date_after_save("won", "negotiation", closed_on, TODAY)
    assert reopened == date(2026, 12, 1)
    assert rules.is_late("negotiation", reopened, TODAY) is True


def test_stage_change_text():
    assert (
        rules.stage_change_text("proposal", "negotiation") == "Moved from Proposal to Negotiation"
    )


def test_position_midpoint_between_two_cards():
    assert positions.position_for_drop([1.0, 2.0, 3.0], 1) == (1.5, None)


def test_position_at_top_and_bottom_of_column():
    assert positions.position_for_drop([1.0, 2.0], 0) == (0.0, None)
    assert positions.position_for_drop([1.0, 2.0], 2) == (3.0, None)


def test_position_in_empty_column():
    assert positions.position_for_drop([], 0) == (1.0, None)


def test_renumbering_kicks_in_when_neighbours_get_too_close():
    new_position, renumbered = positions.position_for_drop([1.0, 1.0000004, 2.0], 1)
    assert renumbered == [1.0, 2.0, 3.0]
    assert new_position == 1.5


def test_order_is_kept_after_60_drops_in_the_same_gap():
    # Cards are (label, position). Each new card is dropped just below "A".
    column = [("A", 1.0), ("B", 2.0)]
    renumbered_count = 0
    for i in range(60):
        pos, renumbered = positions.position_for_drop([p for _, p in column], 1)
        if renumbered is not None:
            renumbered_count += 1
            column = [(label, new) for (label, _), new in zip(column, renumbered)]
        column.insert(1, (f"drop{i}", pos))
        assert [p for _, p in column] == sorted(p for _, p in column)
        assert len({p for _, p in column}) == len(column)
    assert renumbered_count >= 1
    expected = ["A"] + [f"drop{i}" for i in reversed(range(60))] + ["B"]
    assert [label for label, _ in column] == expected
