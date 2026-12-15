# Spec: deals

Potential sales, their stages and the rules that change them. Part of the spec; the summary and index are in `docs/spec.md`. The board is in `pipeline.md`. Deleting, orphaned deals, validation and the table's search and sorting are in `shared.md`.

## Decisions

- **[C5] Leaving Won or Lost.** Moving a deal to Won sets the close date to today. If it's then moved back to an open stage, the date is kept as it is, so the deal may show as late straight away. Editing the date fixes it.
- **[C6] Deal contact from a different organization.** The deal form only offers contacts from the chosen organization, but the API doesn't enforce it, because a contact can move to another organization later. An activity on a deal can name any contact, and the deal's organization's contacts are listed first.

## Data model

### deals

A potential sale.

| Column | Type | Rules |
|---|---|---|
| name | text | required |
| organization_id | integer, nullable, FK, `ON DELETE SET NULL` | required on create and edit |
| contact_id | integer, nullable, FK, `ON DELETE SET NULL` | the main contact, required on create and edit |
| stage | text | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost` |
| value_pence | big integer | [DM-5] required, from £0 to £1,000,000,000. Stored in pence, shown in pounds sterling. A 64-bit integer, because an ordinary Postgres integer counting pence stops at about £21 million |
| probability | integer | 0 to 100, filled in from the stage |
| close_date | date | required, the expected or actual close date |
| position | double precision | the card's place in its column, lower is higher up |

## Business rules

### Stages and probability

| Stage | Default probability | Open? |
|---|---|---|
| New | 10% | yes |
| Qualified | 25% | yes |
| Proposal | 50% | yes |
| Negotiation | 75% | yes |
| Won | 100% | no |
| Lost | 0% | no |

- [BR-1] A new deal takes its stage's probability.
- [BR-1] When the stage changes (form, drag or API), probability is reset to the new stage's default. In the form, the probability field updates when you pick a new stage, and you can then type over it. The form sends `probability_typed: true` when the probability was typed by hand, and only then does a stage change keep the sent value.
- [BR-1] A probability typed by hand is saved and kept until the stage changes.

### Moving to Won or Lost

[BR-2] When a deal's stage changes to Won or Lost, its close date becomes today, unless the close date is already earlier than today, in which case it's kept.

### Late deals

[BR-3] A deal is late when it's in an open stage and its close date is before today. A won or lost deal is never late. The API returns `is_late` on each deal, so the table, the card and the dashboard agree. Late deals get a Raspberry "Late" badge in the table and on the card, and the close date is shown in dark Raspberry.

### Stage-change entries

[BR-4] Every stage change, however it happens, adds an activity: type `stage_change`, on the deal, `occurred_at` now, description "Moved from Proposal to Negotiation", added by the person who changed the stage. It shows in the deal's timeline, in its organization's timeline and in the dashboard's recent activity. Creating a deal doesn't add one.

## API

| Method and path | What it does |
|---|---|
| `GET /api/deals` | [API-3] All deals, with organization and contact names and `is_late` |
| `POST`, `GET {id}`, `PUT {id}`, `DELETE {id}` on `/api/deals` | [API-3] As for organizations. `GET {id}` includes timeline. Create and update accept `probability_typed` (see BR-1) |

## Screens

### Table

[UI-4] Columns:

- **Deals**: Name, Organization, Main contact, Stage (coloured badge), Value, Probability, Close date (with the Late badge).

### Record page

- **Deal**: details including stage, probability, value, expected revenue (value times probability), close date, links to the organization and main contact, and its timeline with a "Log activity" button.
