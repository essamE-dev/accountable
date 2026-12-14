# Spec: Accountable

This file describes Accountable as it is today: what it's for, what it does and how it looks. It's the source of truth for the product, together with the area files in `docs/specs/` that it lists below. This file is the summary; the detail of each area is in its own file. A change updates the spec on its own branch, so that once the change is merged it describes the product with that change in it. The stack is in `docs/TECH_STACK.md`, and the look follows the brand skill (`.claude/skills/brand`).

Each requirement has an ID in square brackets, such as `[BR-3]`. The prefixes are: C (decisions), SCOPE, DM (data model), BR (business rules), API, UI (screens), VD (visual design), SD (sample data), CMD (commands), TS (testing) and CRIT (acceptance criteria). IDs are unique across this file and every area file. IDs are never reused or renumbered. A new requirement takes the next free ID, and the change's `plan.md` says which phase builds it and which test proves it.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## What Accountable is

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

It has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline, built on four kinds of record: organizations, contacts, deals and activities. Each has its own file in the index below.

### Users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved.

### Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.

### Not built yet

Sign-in, user accounts or several users; a record of who did what; following the device's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; making Accountable available beyond the computer it runs on.

## Scope

[SCOPE-1] Everything in this spec, for one user on one computer, in light mode and dark mode, on laptop and desktop screens (1280px wide and up, still usable at 1024px). Nothing under "Not built yet" is in the product.

## Index

Each area file holds that area's decisions, data, rules, API and screens. Choices made where the requirements alone didn't settle the answer are the decisions (C IDs); the rest of the spec follows them.

| File | What it covers | IDs |
|---|---|---|
| `docs/specs/shared.md` | What every record shares: the database basics, API conventions, tables, record page layout, deleting, orphaned records, validation, and what "today" means | C8, DM-1, DM-2, BR-9 to BR-12, BR-14, API-5, API-10, UI-2, UI-3, UI-4, UI-6 |
| `docs/specs/organizations.md` | Organizations: table, API, list columns and record page | DM-3, DM-4, API-1, UI-4 |
| `docs/specs/contacts.md` | Contacts and leads: table, API, list columns, status chips and record page | API-2, UI-4, UI-5 |
| `docs/specs/deals.md` | Deals: table, stages and probability, Won and Lost, late deals, stage-change entries, API, list columns and record page | C5, C6, DM-5, BR-1 to BR-4, API-3, UI-4 |
| `docs/specs/pipeline.md` | The pipeline board: card order, drag and drop, totals, keyboard moves | C4, BR-5 to BR-8, API-4, UI-9 to UI-12 |
| `docs/specs/activities.md` | Activities and follow-ups: table, API, timeline and activity form | BR-13, API-6, API-7, UI-7, UI-8 |
| `docs/specs/dashboard.md` | The dashboard: figure tiles, charts, follow-ups and recent activity | C7, C10, API-8, UI-13, UI-14 |
| `docs/specs/design.md` | Layout, sidebar, dark mode, money and date formats, fonts, colours and design rules | C1, C2, C3, C11, C12, UI-1, UI-15 to UI-18, VD-1 to VD-4 |
| `docs/specs/platform.md` | Sample data, project layout and commands | C9, SD-1 to SD-3, API-9, CMD-1 to CMD-3 |
| `docs/specs/testing.md` | Testing and acceptance criteria | TS-1, CRIT-1 to CRIT-9 |
