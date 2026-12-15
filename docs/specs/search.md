# Spec: search

The search box in the top bar, which finds any organization, contact or deal from any page. Part of the spec; the summary and index are in `docs/spec.md`. The top bar is in `design.md`. The search boxes above the tables (UI-2 in `shared.md`) and the board (UI-10 in `pipeline.md`) are separate and work as before.

## Decisions

- **[C17] Search looks at names only.** It matches the names of organizations, contacts and deals, and not emails, notes or activities. Each result shows a second detail to tell similar names apart. The search box above a table still finds a contact by email or phone.

## Business rules

- [BR-19] A record matches if its name contains the text typed, ignoring case and any spaces at either end. Case is ignored for every letter, so "élan" finds "Élan". Accents matter, so "elan" doesn't, but it makes no difference how the accent was typed. `%` and `_` are ordinary characters.
- [BR-20] Results are in three groups, Organizations, Contacts and Deals, with at most 5 in each. Names that start with the text come first, then the rest, each in alphabetical order.
- [BR-19] The same records give the same results in the same order on SQLite and Postgres.

## API

| Method and path | What it does |
|---|---|
| `GET /api/search?q=text` | [API-15] The three groups. Each has the total number of matches and up to 5 results with ID, name and detail. Blank text gives empty groups |

The detail is the industry for an organization (nothing if it has none), the organization for a contact, and the organization and stage for a deal. A contact or deal with no organization says "No organization".

## Screens

- [UI-26] The box is on the left of the top bar on every page, with a search icon and the placeholder "Search organizations, contacts and deals". Results show in a dropdown under it as you type, from the first character.
- [UI-26] Each group has its heading and shows its results as a name with the detail beside it. A group with no matches is left out. If a group has more than 5 matches, its heading says so: "Contacts, 5 of 12".
- [UI-27] The first result is highlighted. The up and down arrow keys move through all the groups as one list, going round at each end, Enter opens the highlighted result's page, and so does a click. Opening a result closes the dropdown and clears the box.
- [UI-27] Escape, Tab or a click outside closes the dropdown and keeps the text; the down arrow or a click in the box opens it again. Screen readers hear the box as a search field with a list of results, and the highlighted result as you move.
- [UI-28] No match shows "No organizations, contacts or deals match 'xyz'". If the search fails, it shows "Search isn't working right now. Try again.", and Enter tries again. The results always belong to the text in the box, even if an earlier search answers late.
