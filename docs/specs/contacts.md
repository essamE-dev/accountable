# Spec: contacts

People we deal with, including leads. Part of the spec; the summary and index are in `docs/spec.md`. Deleting, orphaned contacts, validation and the table's search and sorting are in `shared.md`.

## Data model

### contacts

A person we deal with. A lead is a contact with the lead status, so there's no separate list of leads.

| Column | Type | Rules |
|---|---|---|
| name | text | required |
| email | text | required, valid email address |
| phone | text, nullable | |
| job_title | text, nullable | |
| organization_id | integer, nullable, FK, `ON DELETE SET NULL` | required on create and edit, can become empty when its organization is deleted |
| status | text | `lead`, `qualified` or `customer`, required |

## API

| Method and path | What it does |
|---|---|
| `GET /api/contacts?status=lead` | [API-2] All contacts, with organization name, optional status filter |
| `POST`, `GET {id}`, `PUT {id}`, `DELETE {id}` on `/api/contacts` | [API-2] As for organizations. `GET {id}` includes organization, deals and timeline |

## Screens

### Table

[UI-4] Columns:

- **Contacts**: Name, Organization, Job title, Email, Phone, Status. [UI-5] Above the table, a row of filter chips: All, Leads, Qualified, Customers, each with a count.

### Record page

- **Contact**: details including a link to the organization, its deals, and its timeline with a "Log activity" button.
