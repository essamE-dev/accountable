# Spec: organizations

Companies we do business with. Part of the spec; the summary and index are in `docs/spec.md`. Deleting, validation and the table's search and sorting are in `shared.md`.

## Data model

### organizations

A company we do business with. An organization has many contacts and many deals.

| Column | Type | Rules |
|---|---|---|
| name | text | required, trimmed, not blank |
| website | text, nullable | [DM-3] if given, a valid `http` or `https` address. `acme.com` is accepted and saved as `https://acme.com` |
| industry | text, nullable | [DM-4] free text, the form suggests the values already used |
| notes | text, nullable | |

## API

| Method and path | What it does |
|---|---|
| `GET /api/organizations` | [API-1] All organizations, with contact count, deal count and open pipeline value |
| `POST /api/organizations` | [API-1] Create |
| `GET /api/organizations/{id}` | [API-1] One organization, with its contacts, deals and combined timeline |
| `PUT /api/organizations/{id}` | [API-1] Update |
| `DELETE /api/organizations/{id}` | [API-1] Delete, following the delete rules (BR-9 in `shared.md`) |

## Screens

### Table

[UI-4] Columns:

- **Organizations**: Name, Industry, Website, Contacts, Open deals, Open value.

### Record page

- **Organization**: details, a panel of its contacts, a panel of its deals, and one timeline of the activities on all of them, newest first. Each entry says which contact or deal it's on.
