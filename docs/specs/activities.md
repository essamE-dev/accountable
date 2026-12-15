# Spec: activities

Notes, calls, emails, stage-change entries and follow-ups, and the timelines that show them. Part of the spec; the summary and index are in `docs/spec.md`. Stage-change entries are made by the rule in `deals.md` (BR-4), deleting and validation are in `shared.md`, and who added an activity is in `accounts.md`.

## Data model

### activities

Something that happened, or needs to happen, with a contact or deal.

| Column | Type | Rules |
|---|---|---|
| type | text | `note`, `call`, `email` or `stage_change` |
| description | text | required |
| occurred_at | datetime | required, "when it happened" |
| contact_id | integer, nullable, FK | at least one of contact or deal, for user-made activities |
| deal_id | integer, nullable, FK | |
| follow_up_date | date, nullable | |
| follow_up_done | boolean | default false |
| from_stage, to_stage | text, nullable | only for `stage_change` entries |

`stage_change` entries are made by the backend only. They can't be created, edited or deleted through the activity form, and they always have a deal and no contact. They're added by the person who changed the stage (BR-17 in `accounts.md`).

## Business rules

### Follow-ups

[BR-13] An activity with a follow-up date that isn't done is a follow-up. It's overdue if the date is before today and upcoming otherwise. Ticking it done (from the dashboard or the timeline) sets `follow_up_done`. Done follow-ups disappear from the dashboard and show as done in the timeline.

## API

| Method and path | What it does |
|---|---|
| `POST /api/activities`, `PUT /api/activities/{id}`, `DELETE /api/activities/{id}` | [API-6] Activities. Refuses `stage_change` |
| `PATCH /api/activities/{id}/follow-up` | [API-7] Body `{done}` |

## Screens

### Timeline and the activity form

- [UI-7] Newest first. Each entry has an icon for its type (note, call, email, stage change), the description, when it happened, who added it (UI-23 in `accounts.md`), the linked contact or deal, and the follow-up date with a Done checkbox if there is one. Activities can be edited and deleted from the timeline.
- [UI-7] Stage-change entries are shown smaller, as a line such as "Moved from Proposal to Negotiation" with who moved it, and no edit or delete.
- [UI-8] The activity form has type (three buttons: Note, Call, Email), description, when (defaults to now), contact and deal (one is filled in from the page it was opened on; on a deal, the contact can be added too, and the activity then shows in both timelines), and an optional follow-up date.
