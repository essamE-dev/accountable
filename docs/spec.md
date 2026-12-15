# Spec: Accountable

This file describes Accountable as it is today: what it's for, what it does and how it looks. It's the source of truth for the product, together with the area files in `docs/specs/` that it lists below. This file is the summary; the detail of each area is in its own file. A change updates the spec on its own branch, so that once the change is merged it describes the product with that change in it. The stack is in `docs/TECH_STACK.md`, and the look follows the brand skill (`.claude/skills/brand`).

Each requirement has an ID in square brackets, such as `[BR-3]`. The prefixes are: C (decisions), SCOPE (scope), DM (data model), BR (business rules), API, UI (screens), VD (visual design), SD (sample data), CMD (commands), TS (testing) and CRIT (acceptance criteria). IDs are unique across this file and every area file. IDs are never reused or renumbered; a requirement that goes away keeps its ID, marked as retired. A new requirement takes the next free ID, and the change's `plan.md` says which phase builds it and which test proves it.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## What Accountable is

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM that a small team shares on the web: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

It has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline, built on four kinds of record: organizations, contacts, deals and activities. Everyone signs in and works on the same records, and each record shows who added it. A search box in the top bar finds any organization, contact or deal, and a menu under your initials holds the theme and signing out. Each area has its own file in the index below.

### Users and systems

- A small sales team, each signing in with their own email and password. Everyone can see and do everything.
- Whoever manages Accountable for the team adds and removes people in Supabase's dashboard.
- Supabase holds the team's data (Postgres) and handles sign-in (Supabase Auth). Render runs the app.

### Constraints

- The technology in `docs/TECH_STACK.md`.
- The team's Accountable is on the web and needs an internet connection, for Supabase.
- It also runs locally with one documented command that works on Mac, Linux and Windows. This local mode has its own sample data and made-up teammates, and needs no internet connection or Supabase settings.
- The browser never holds a secret: only Supabase's publishable key and the signed-in person's own session. Every request for data is checked by the backend.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the local data to the sample data, to start again from scratch. It can't reset the team's data.

### Not built yet

Roles and permissions; a sign-up page, a "Forgot password" link (the next step for sign-in, once there's an email service), changing your own password in the app, or signing in with Google or magic links; a full history of changes, including who deleted what; seeing other people's changes without a refresh, or a warning when two people edit the same record; moving data from a local database to Supabase; a layout for phones; AI features; email, calendar or phone integrations; currencies other than pounds sterling; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Scope

[SCOPE-1] Everything in this spec, for one small team sharing one set of data on the web, in light mode and dark mode, on laptop and desktop screens (1280px wide and up, still usable at 1024px). Nothing under "Not built yet" is in the product.

## Index

Each area file holds that area's decisions, data, rules, API and screens. Choices made where the requirements alone didn't settle the answer are the decisions (C IDs); the rest of the spec follows them.

| File | What it covers | IDs |
|---|---|---|
| `docs/specs/shared.md` | What every record shares: the database basics, API conventions, tables, record page layout, deleting, orphaned records, validation, two people changing the same record, and what "today" means | C8, C16, DM-1, DM-2, DM-8, DM-9, BR-9 to BR-12, BR-14, API-5, API-10, UI-2, UI-3, UI-4, UI-6 |
| `docs/specs/accounts.md` | Sign-in, people, the user menu, who can use the API, and who added and changed each record | C14, C15, C19, C20, C21, DM-6, DM-7, BR-15 to BR-18, API-11 to API-14, UI-19 to UI-23 |
| `docs/specs/search.md` | The search box in the top bar | C17, BR-19, BR-20, API-15, UI-26 to UI-28 |
| `docs/specs/organizations.md` | Organizations: table, API, list columns and record page | DM-3, DM-4, API-1, UI-4 |
| `docs/specs/contacts.md` | Contacts and leads: table, API, list columns, status chips and record page | API-2, UI-4, UI-5 |
| `docs/specs/deals.md` | Deals: table, stages and probability, Won and Lost, late deals, stage-change entries, API, list columns and record page | C5, C6, DM-5, BR-1 to BR-4, API-3, UI-4 |
| `docs/specs/pipeline.md` | The pipeline board: card order, drag and drop, totals, keyboard moves | C4, BR-5 to BR-8, API-4, UI-9 to UI-12 |
| `docs/specs/activities.md` | Activities and follow-ups: table, API, timeline and activity form | BR-13, API-6, API-7, UI-7, UI-8 |
| `docs/specs/dashboard.md` | The dashboard: figure tiles, charts, follow-ups and recent activity | C7, C10, API-8, UI-13, UI-14 |
| `docs/specs/design.md` | Layout, sidebar, top bar, the theme (Light, Dark, System), money and date formats, fonts, colours and design rules | C1, C2, C3, C11, C12, UI-1, UI-15 to UI-18, UI-24, UI-25, UI-29, VD-1 to VD-5 |
| `docs/specs/platform.md` | Local mode, sample data, project layout, commands, settings and Render | C9, C13, C18, SD-1 to SD-5, API-9, CMD-1 to CMD-6 |
| `docs/specs/testing.md` | Testing and acceptance criteria | TS-1 to TS-4, CRIT-1 to CRIT-15 |
