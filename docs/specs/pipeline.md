# Spec: pipeline

The board of deals by stage, with drag and drop. Part of the spec; the summary and index are in `docs/spec.md`. Stages, probability and the Won and Lost rules are in `deals.md`, and the stage colours in `design.md`.

## Decisions

- **[C4] Dragging an orphaned deal.** A deal left without an organization or main contact has to get one on its next edit, but dragging it on the board doesn't count as an edit. Moving a card changes only its stage and place, so a drag is never refused. The form is where the missing fields are asked for.

## Business rules

### Pipeline order

[BR-5] Each card has a `position` number. Dropping a card between two others gives it the midpoint of their positions. Dropping at the top or bottom of a column gives it the first position minus 1 or the last position plus 1. If two neighbours get too close together (less than 0.000001 apart), the backend renumbers that column 1, 2, 3 and so on. Moving a card counts as a change to that deal by the person who moved it; being renumbered doesn't (BR-17 in `accounts.md`). [BR-6] A new deal added in a column goes to the top. [BR-7] A stage changed in the form puts the deal at the top of its new column.

[BR-8] The board's totals and the columns' totals update on the screen as soon as the card is dropped (an optimistic update), and roll back with an error message if the save fails, including when someone else has deleted the deal.

## API

| Method and path | What it does |
|---|---|
| `PATCH /api/deals/{id}/move` | [API-4] Body `{stage, before_id, after_id}`. Changes stage and place, applies the stage rules, returns the deal |

## Screens

### Pipeline

Built with dnd-kit.

- [UI-9] Six columns, New to Lost, side by side, scrolling sideways if the screen is narrow. Won and Lost are slightly narrower and set apart by a gap, as they're closed deals.
- [UI-9] Each column header has the stage name on its stage colour, the number of deals, the total value and the expected revenue.
- [UI-10] Above the board, a summary panel: open deals, total open value, total expected revenue (open stages only), the number of late deals, and a search box that narrows the cards shown.
- [UI-9] A card shows the deal name, organization, value and probability, then the close date on its own line with the Late badge if late. Clicking a card opens the deal.
- [UI-11] Columns are a light grey-blue (`#E5ECEE`) with white cards, or in dark mode Midnight `#073B4C` with black cards. The card being dragged tilts slightly and lifts with a shadow; in dark mode, where a shadow barely shows on black, it also turns a shade lighter (`#0B3140`). The place it will land shows as a Sea Green tinted space.
- [UI-11] Drag a card to any place in any column, including higher or lower in its own column. A placeholder shows where it will land, and the card stays where it was dropped.
- [UI-11] An "Add deal" button at the top of each column, Won and Lost included, opens the deal form with that stage already picked.
- [UI-12] Keyboard: a card can be picked up with Space and moved with the arrow keys (dnd-kit supports this).
