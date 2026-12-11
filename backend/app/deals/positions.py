"""Card positions within a pipeline column. Lower numbers sit higher up."""

MIN_GAP = 0.000001


def position_for_drop(column: list[float], index: int) -> tuple[float, list[float] | None]:
    """Position for a card dropped at `index` among the other cards of a column.

    `column` holds the other cards' positions, sorted. Returns the new position and,
    when the two neighbours are too close together, the renumbered positions
    (1, 2, 3, ...) the other cards must be given first.
    """
    above = column[index - 1] if index > 0 else None
    below = column[index] if index < len(column) else None
    if above is None and below is None:
        return 1.0, None
    if above is None:
        return below - 1, None
    if below is None:
        return above + 1, None
    if below - above < MIN_GAP:
        renumbered = [float(n) for n in range(1, len(column) + 1)]
        return (renumbered[index - 1] + renumbered[index]) / 2, renumbered
    return (above + below) / 2, None


def top_position(column: list[float]) -> float:
    return position_for_drop(column, 0)[0]
