# Spec: shared across records

Rules that apply to every kind of record (organizations, contacts, deals and activities): the database basics, the API's conventions, tables, record pages, deleting, orphaned records and validation. Part of the spec; the summary and index are in `docs/spec.md`.

## Decisions

- **[C8] What "today" means.** Late deals, overdue follow-ups and the 12-month window use the computer's local date. Close dates and follow-up dates are plain dates with no time, and an activity's "when" is a local date and time.

## Data model

[DM-1] SQLite, one file at `backend/data/accountable.db` (path can be changed with the `ACCOUNTABLE_DB` environment variable, which is how tests get their own database). Tables are defined with SQLAlchemy Core. Every table has `id` (integer, primary key), `created_at` and `updated_at` (UTC timestamps).

The tables are in each area's file: organizations, contacts, deals, activities.

[DM-2] Foreign keys are switched on for every SQLite connection (`PRAGMA foreign_keys = ON`). Deleting activities along with a contact or deal is done in the delete endpoint, inside one transaction, because the rule depends on whether the activity is also on the other record.

## Business rules

### Deleting

[BR-10] Every delete asks first, in a dialog that names the record and says, with counts, what happens to linked records. For example: "Delete Acme Ltd? Its 4 contacts and 3 deals will be kept, with no organization." If the counts can't be loaded, the dialog still names the record and its kind, and the Delete button is disabled.

[BR-9] What each delete does:

| Deleting | Linked records |
|---|---|
| Organization | Its contacts and deals are kept, with no organization. Activities aren't affected. |
| Contact | Its deals are kept, with no main contact. Its activities are deleted, except those also on a deal: those stay, with the contact removed. |
| Deal | Its stage-change entries are deleted. Its other activities are deleted, except those also on a contact: those stay, with the deal removed. |
| Activity | Nothing else changes. |

The dialog's counts come from `GET /api/{type}/{id}/delete-impact`, so the dialog says exactly what the delete will do.

### Orphaned records

[BR-11] A contact with no organization, or a deal with no organization or main contact, shows "No organization" or "No main contact" in Raspberry in the table, on its page and on its card. [BR-12] On its next edit, that field is empty and required like any other, so it can't be saved until one is picked.

### Validation

[BR-14] The backend is the source of truth: Pydantic models check every create and update and return `422` with `{"errors": {field: message}}`. The frontend runs the same rules before sending (Zod schemas), so messages show straight away, next to each field, in plain words such as "Enter an email address, like name@company.com" or "Enter a value from $0 to $1,000,000,000". If the backend still refuses, its messages show next to the same fields.

Required fields:

- Organization: name. A website, if given, must be a valid web address.
- Contact: name, email (a valid address), organization and status.
- Deal: name, organization, main contact, stage, value, and close date. Probability is filled in from the stage.
- Activity: type, description, when it happened, and at least one contact or deal.

## API

JSON over HTTP, all under `/api`. FastAPI serves its own docs at `/docs`. [API-10] Money goes over the API as `value` in dollars with two decimal places, and is turned into cents in the backend.

Each area's file lists its own endpoints. These serve every record type:

| Method and path | What it does |
|---|---|
| `GET /api/{type}/{id}/delete-impact` | [API-5] The counts for the delete dialog |

Searching and sorting happen in the browser. With a few hundred rows at most, that keeps them instant and the API simple.

## Screens

### Tables (Organizations, Contacts, Deals)

Built with TanStack Table. Tables are how new organizations, deals, leads and customers are added.

- [UI-2] A search box above the table filters across the visible text columns as you type.
- [UI-2] Click a heading to sort, click again to reverse. An arrow shows the sort.
- [UI-2] Every matching row in one list, with no paging, scrolling inside the panel, with the heading row staying at the top. A count shows "32 deals".
- [UI-3] Each row has Edit and Delete icon buttons on the right. Clicking anywhere else on the row opens the record's page.
- [UI-3] Add and Edit open the form in a panel that slides in from the right (a drawer), so the table stays in view.
- [UI-2] An empty search shows "No deals match 'xyz'" with a button to clear the search.

[UI-4] Columns: each table's columns are in its area's file (organizations, contacts, deals).

### Record pages

[UI-6] Two columns: details on the left (one panel, with Edit and Delete), linked records and the timeline on the right.

What each record page shows is in its area's file (organizations, contacts, deals).
