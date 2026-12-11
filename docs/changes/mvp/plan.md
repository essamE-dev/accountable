# Plan: building the Accountable MVP

This plan builds what `docs/spec.md` describes, which in turn follows `docs/changes/mvp/intent.md`. The look follows mockup 1 in `docs/mockups/1-calm/`. No code has been written yet.

Each phase lists the spec IDs it delivers (such as `BR-3`), and section 5 maps every spec ID to its phase and its proof.

## 1. Files that change

Everything is new, apart from the docs and `.gitignore`.

### Repo root

| File | What it's for |
|---|---|
| `package.json`, `package-lock.json` | npm workspaces (`frontend`), the `dev`, `test` and `seed` scripts, and dev tools used at the root (`concurrently`, `@playwright/test`) |
| `pyproject.toml`, `uv.lock` | The backend's Python project: FastAPI, Uvicorn, SQLAlchemy, Pydantic, pytest, httpx |
| `.gitignore` | Already ignores `*.db`. Add `backend/data/*` except a `.gitkeep` |
| `docs/STATUS.md` | How to install and run, and progress after each phase |
| `docs/changes/mvp/plan.md` | This file |

### Backend: `backend/`

Code is grouped by feature. Each feature folder holds its routes, its Pydantic schemas and a `service.py` with its queries, so routes stay thin and a feature's code lives in one place. `core/` holds what every feature uses. Every folder has an empty `__init__.py`, including `backend/` itself.

| File | What it's for |
|---|---|
| `app/main.py` | The FastAPI app: each feature's router under `/api`, `GET /api/health`, seeding a new database on start |
| `app/core/config.py` | Reads the database path (`ACCOUNTABLE_DB`, default `backend/data/accountable.db`) |
| `app/core/db.py` | The engine, foreign keys switched on for each connection, and creating tables on start. The only SQLite-specific code lives here |
| `app/core/tables.py` | The four tables in SQLAlchemy Core. Kept together because they link to each other |
| `app/core/clock.py` | One `today()` and `now()` that every rule uses, so tests can fix the date |
| `app/organizations/` | `routes.py`, `schemas.py`, `service.py`: list, create, read (with contacts, deals and combined timeline), update, delete and delete impact |
| `app/contacts/` | `routes.py`, `schemas.py`, `service.py`: the same for contacts, with the status filter. The delete handles the contact's activities |
| `app/deals/` | `routes.py`, `schemas.py`, `service.py`: the same for deals, plus `PATCH /move`. The delete handles the deal's activities |
| `app/deals/rules.py` | Stage probabilities, the Won and Lost close-date rule, `is_late`, stage-change text |
| `app/deals/positions.py` | Card positions: midpoint, top, bottom, renumbering |
| `app/activities/` | `routes.py`, `schemas.py`, `service.py`: create, update, delete, mark a follow-up done, refuse `stage_change`. `service.py` also adds stage-change entries and builds the timelines that the other features use |
| `app/dashboard/` | `routes.py` for `GET /api/dashboard`, and `figures.py` for the tiles, 12 months of won and lost, pipeline by stage, funnel, follow-ups and recent activity |
| `app/seed/` | `run.py` builds the sample data relative to today with a fixed random seed, `names.py` holds the made-up names, and `__main__.py` lets it run as `uv run python -m backend.app.seed` |
| `data/.gitkeep` | Keeps the folder for the database file |
| `tests/conftest.py` | A fresh temporary database and a fixed date for each test, and an API test client |
| `tests/test_*.py` | Listed under Proof |

`pyproject.toml` sets `pythonpath = ["."]` and `testpaths = ["backend/tests"]` for pytest, so `backend.app` imports work from the repo root.

### Frontend: `frontend/`

Code is grouped by feature too. `shared/` holds what two or more features use, and never imports from a feature. A feature can use another feature's parts (the pipeline uses the deal form, for example), as long as no two features import each other. No `index.ts` re-export files.

| File | What it's for |
|---|---|
| `package.json`, `index.html`, `vite.config.ts`, `tsconfig*.json` | The Vite and React app. Vite forwards `/api` to port 8000 (or the port in an environment variable, for tests). An `@` alias points to `src/` |
| `vitest.config.ts`, `src/test/setup.ts` | Vitest with jsdom and Testing Library |
| `src/app/main.tsx`, `src/app/App.tsx`, `src/app/NotFoundPage.tsx` | Start-up, React Router pages, TanStack Query provider |
| `src/shared/api/client.ts` | Fetch wrapper that turns `422` replies into field errors |
| `src/shared/api/keys.ts` | TanStack Query keys for every feature in one place, so a change in one feature can refresh another (moving a deal refreshes the dashboard) without the features importing each other |
| `src/shared/lib/money.ts`, `dates.ts`, `stages.ts` | "$12,500", "$12.5k", "9 Dec 2026", and stage names, colours and default probabilities |
| `src/shared/layout/` | `Sidebar`, `PageHeader`, `Panel` |
| `src/shared/ui/` | `Button`, `StageBadge`, `StatusBadge`, `LateBadge`, `OrphanLabel`, `Money` (short figure with the full one on hover), `SearchBox`, `Drawer`, `ConfirmDeleteDialog`, `FieldError`, `EmptyState` |
| `src/shared/DataTable.tsx` | TanStack Table with search, sorting, a sticky heading, row actions and a count |
| `src/shared/styles/tokens.css`, `global.css` | Brand colours (including the darker text versions), fonts from `@fontsource`, panel and button styles from mockup 1 |
| `src/shared/assets/accountable.jpg` | A copy of the illustration for the sidebar crop |
| `src/features/organizations/` | `api.ts` (types and hooks), `schema.ts` (Zod), `OrganizationForm`, `OrganizationsPage`, `OrganizationPage` |
| `src/features/contacts/` | The same for contacts, with the status chips |
| `src/features/deals/` | The same for deals |
| `src/features/activities/` | `api.ts`, `schema.ts`, `ActivityForm`, `Timeline`, `FollowUpList`, `RecentActivity` |
| `src/features/pipeline/` | `PipelinePage`, `Board`, `Column`, `DealCard`, `PipelineSummary` (dnd-kit), and `pipeline.ts` for board totals, the optimistic move and which neighbours a dropped card sits between |
| `src/features/dashboard/` | `DashboardPage`, `api.ts`, `charts.ts` (shaping the response into chart data), and `charts/` with `StatTile`, `RevenueLine`, `WonLostBars`, `PipelineByStage`, `Funnel` (Recharts where it fits) |
| `src/**/*.test.ts(x)` | Next to the file they test. Listed under Proof |

### End-to-end: `e2e/`

| File | What it's for |
|---|---|
| `playwright.config.ts` | Uses the installed Chrome, runs one test at a time, starts the backend on port 8001 with `e2e/.data/test.db` and Vite on port 5174, so tests never touch your data or a running dev server |
| `helpers.ts` | Resets the test database to the sample data before each test, and fails any test that logs a console error |
| `*.spec.ts` | Listed under Proof |

## 2. Order of work

Each phase ends with `npm test` passing and a line in `docs/STATUS.md`. Nothing in a later phase starts until the one before it passes.

### Phase 0: skeleton

- Root `package.json` with workspaces and the three scripts, `pyproject.toml` with uv and the pytest settings, the `backend/app/` and `frontend/src/` folders as laid out in section 1, the Vite app, and a FastAPI app with `/api/health`.
- `npm run dev` starts both and the browser shows the page.
- `npm test` runs one placeholder test in each of pytest, Vitest and Playwright.
- Brand tokens, bundled fonts, and the layout from mockup 1: sidebar, page header, empty pages for all five sections.
- Check the current docs (Context7) for each library before using it: FastAPI, SQLAlchemy Core, Vite, React Router, TanStack Query and Table, dnd-kit, Recharts, React Hook Form, Zod and Playwright.

Delivers: C1, C2, C3, UI-1, VD-1, VD-2, VD-3, API-9, CMD-1 (`dev`, `test`), TS-1.

### Phase 1: backend data and rules

- `core/` (config, engine, tables, clock), `deals/rules.py`, `deals/positions.py`, each feature's schemas and validation messages.
- Routes, schemas and `service.py` for organizations, contacts, deals and activities, the delete rules and delete impact (each in the feature it deletes), `PATCH /move`, and marking follow-ups done.
- Stage-change entries on every stage change.
- Changing a deal's stage through `PUT` puts it at the top of its new column.

Delivers: C4, C5, C8, DM-1 to DM-5, BR-1 to BR-7, BR-9, BR-12, BR-13 (backend), BR-14, API-1 to API-7, API-10.

### Phase 2: sample data

- `seed/`: 15 organizations, 40 contacts, 43 deals (18 open, about 17 won, 8 lost, every month with a closed deal, at least 3 late), 80 activities, and believable stage-change history for every deal past New.
- Seeding on first start, and `npm run seed` to reset. The reset empties and refills the tables inside the database, without deleting the file (see risk 3).

Delivers: C9, SD-1, SD-2, SD-3, CMD-1 (`seed`).

### Phase 3: dashboard API

- `dashboard/figures.py` and its route: tiles, the 12 months of won and lost, pipeline by stage, funnel, follow-ups and recent activity.

Delivers: C7, C10, API-8, BR-13 (dashboard figures).

### Phase 4: frontend building blocks

- `shared/`: API client and query keys, `lib/` helpers, layout, UI parts, `DataTable`, `Drawer`, `ConfirmDeleteDialog`. Each feature's `api.ts`, `schema.ts` and form.
- `Money` shows the short figure and the full one on hover.
- The organization form suggests industries already used (a `datalist` built from the organizations list).
- The activity form, opened on a deal, lists the deal's organization's contacts first, then everyone else.

Delivers: C6, DM-4, BR-1 (form), BR-10 (dialog), BR-12 (form), BR-14 (Zod), UI-3 (drawer), UI-8 (form), UI-15, UI-16.

### Phase 5: tables

- Organizations, Contacts (with status chips) and Deals pages: search, sort, add, edit, delete with the dialog, field errors, orphan labels and the Late badge.

Delivers: UI-2, UI-3, UI-4, UI-5, BR-3 (table), BR-10, BR-11 (tables).

### Phase 6: record pages and activities

- Organization, contact and deal pages, timelines (including the combined organization timeline), the activity form, editing and deleting activities, and follow-ups.

Delivers: UI-6, UI-7, UI-8, BR-4 (shown in timelines), BR-11 (record pages), BR-13 (timeline).

### Phase 7: pipeline

- The board with dnd-kit: moving between and within columns, the drop placeholder, live totals with roll-back on failure, adding a deal into a column, keyboard moves.
- The summary panel above the board, with its search box narrowing the cards.
- Late badges and orphan labels on cards. An orphaned card can still be dragged.

Delivers: C4 (board), UI-9, UI-10, UI-11, UI-12, BR-3 (card), BR-5, BR-6, BR-8, BR-11 (cards).

### Phase 8: dashboard page

- The four tiles and six panels as in mockup 1 (revenue line, won and lost bars, pipeline by stage, funnel, follow-ups, recent activity), wired to `GET /api/dashboard`, refreshed after any change.
- Chart tooltips with exact dollar figures, and an empty state for each chart.

Delivers: UI-13, UI-14, BR-13 (dashboard list).

### Phase 9: finish and prove it

- Compare each screen against the mockup 1 screenshots and fix differences.
- Check every screen at 1280px and 1024px wide.
- Run the commands on a clean clone. Check they don't use any syntax that only works on Mac.
- Write the run instructions in `docs/STATUS.md`.
- Do success criterion 8 by hand: a full walkthrough in Chrome as a salesperson would use it, every section and action, with the console open. Note the result in `docs/STATUS.md`.
- Run the coverage check in section 5 and confirm every spec ID is in the table.

Delivers: SCOPE-1, CMD-2, CMD-3, CRIT-7, CRIT-8, and the final check of VD-1 to VD-3.

## 3. Risks

| # | Risk | What we do about it |
|---|---|---|
| 1 | **Drag and drop within and across columns** is the hardest part. dnd-kit needs a sortable list per column and careful handling of drops onto empty columns and onto other cards. | Build it in its own phase. Keep the "which neighbours did it land between" logic in `features/pipeline/pipeline.ts` with unit tests. Cover every kind of drop in end-to-end tests, including after a reload. |
| 2 | **Live totals and failed saves.** Totals update before the server replies, so a failed save leaves wrong numbers. | Optimistic update through TanStack Query with roll-back on error, and a test that forces a failed save. |
| 3 | **Resetting while the app runs.** Deleting the database file fails on Windows while the backend has it open, and a running server would keep using the old file. | `npm run seed` and the test reset empty and refill the tables in one transaction, without deleting the file. Spec section 7 (SD-3) already says this. |
| 4 | **Commands that only work on Mac.** Setting environment variables inline (`X=1 cmd`) doesn't work in Windows shells. | Environment for tests is set in `playwright.config.ts` and `conftest.py`, never in npm scripts. Scripts only call `uv run`, `npm` and `playwright`. |
| 5 | **Dates.** Late deals, overdue follow-ups and month buckets depend on today. Tests can fail near midnight or at month ends, and the browser and backend could disagree. | All rules read the date from `core/clock.py`. Unit tests fix the date. Late and overdue flags come from the backend, so the browser never works them out itself. |
| 6 | **A funnel that makes sense.** It depends on stage-change history, which the seed must create in the right order. | A seed test checks that every deal's history is in stage order and ends at its current stage. A dashboard test checks the funnel against counts done by hand. |
| 7 | **Library versions.** Recharts, dnd-kit and React Hook Form must work with the React version Vite installs. | Check the current docs in phase 0 and pin versions in `package-lock.json`. |
| 8 | **No console errors**, which is a success criterion. React warnings such as missing keys count. | The end-to-end helper fails any test whose page logs a console error or warning, from phase 5 on. |
| 9 | **Money rounding.** Floats lose cents. | Store cents as integers. Only turn them into dollars at the API boundary and in formatting, with tests on both. |
| 10 | **Card position precision.** Many drops between the same two cards run out of space between their position numbers. | Renumber the column when two neighbours are closer than 0.000001, with a test that does 60 drops in the same gap. |
| 11 | **Fonts need internet.** | Bundle them with `@fontsource`. An end-to-end check blocks requests to Google and checks the fonts still load. |
| 12 | **Scope.** Five sections, four forms and many rules is a lot for one pass. | Phases are small and each one is proven before the next. The mockup settles the look, so screens aren't redesigned while being built. |

## 4. Proof

`npm test` runs all three groups and fails if any test fails. Each test is named after what it proves.

### Backend unit tests (pytest, `backend/tests/`)

Each test gets a fresh temporary database and a fixed date (9 Dec 2026).

**`test_rules.py`**
- New deal takes its stage's probability (10, 25, 50, 75, 100, 0).
- Changing stage resets probability to the new stage's default.
- A probability set by hand is kept when other fields change, and replaced when the stage changes.
- Moving to Won or Lost sets the close date to today when it was in the future.
- Moving to Won or Lost keeps a close date already in the past.
- An open deal with a close date before today is late. Today and later is not late.
- Won and Lost deals are never late.
- A deal moved from Won back to an open stage keeps its date and can be late.
- Stage-change text reads "Moved from Proposal to Negotiation".
- Position helpers: midpoint between two cards, top and bottom of a column, an empty column.
- Renumbering kicks in when neighbours get too close, and order is kept after 60 drops in the same gap.

**`test_organizations.py`, `test_contacts.py`, `test_deals.py`, `test_activities.py`**
- Create, read, list, update and delete each record, and each change is still there when read back.
- Contacts can be filtered by status.
- Organization list includes contact count, deal count and open pipeline value, matching totals worked out by hand.
- Deal list includes organization and contact names and `is_late`.
- Organization page data includes its contacts, deals and one combined timeline, newest first, with no duplicates for an activity on both a contact and a deal.
- Contact and deal timelines are newest first and include stage-change entries (deal only).
- An activity naming both a contact and a deal shows in both timelines.
- Marking a follow-up done, and undoing it.
- `stage_change` activities can't be created, edited or deleted through the API.

**`test_validation.py`**
- Each required field missing returns `422` with a message for that field: organization name; contact name, email, organization, status; deal name, organization, main contact, stage, value, close date; activity type, description, when, and contact or deal.
- Bad email, bad website, negative value and probability outside 0 to 100 are refused.
- `acme.com` is saved as `https://acme.com`.
- A deal with no organization can be moved on the board, but its edit is refused until one is given.

**`test_pipeline_move.py`**
- Moving to another column changes stage, probability and position, and adds one stage-change entry.
- Moving within a column changes only position, with no stage-change entry.
- Moving to the top, the bottom and an empty column.
- Moving to Won applies 100% and the close-date rule.
- A new deal added at a stage goes to the top of that column.
- Changing a deal's stage through `PUT` puts it at the top of its new column. A `PUT` that keeps the stage leaves its position alone.

**`test_deletes.py`**
- Deleting an organization keeps its contacts and deals, with no organization.
- Deleting a contact keeps its deals with no main contact, deletes its contact-only activities, and keeps activities also on a deal, with the contact removed.
- Deleting a deal deletes its stage-change entries and deal-only activities, and keeps activities also on a contact, with the deal removed.
- Delete-impact counts match what the delete then does, for each type.
- A failed delete changes nothing (one transaction).

**`test_dashboard.py`**
- Open pipeline value, expected revenue, revenue won and deals won match totals worked out by hand on a small dataset.
- Monthly series has exactly 12 months, ending with the current month, and puts each won and lost deal in the month of its close date.
- Pipeline by stage covers only open stages, with value and expected revenue.
- Funnel counts each deal up to the furthest stage it reached, covers deals created in the last 12 months, and doesn't include Lost as a step.
- Follow-ups are split into overdue and upcoming (next 14 days), and done ones are left out.
- Recent activity is the latest 10, newest first, including stage changes.
- Marking a deal Won or adding a follow-up changes the response straight away.

**`test_seed.py`**
- Counts: 15 organizations, 40 contacts, 43 deals (18 open, 25 won or lost), 80 activities.
- Contacts at every status, deals at every stage, at least 3 late deals, every one of the last 12 months has a closed deal, and some follow-ups overdue and some upcoming.
- Every deal's stage history is in order and ends at its current stage.
- Running the seed twice on the same day gives the same data.
- Resetting a database that already has changes brings back exactly the sample data, without deleting the file.

### Frontend unit tests (Vitest, next to the files they test in `frontend/src/`)

- **`shared/lib/money.test.ts`**: "$12,500", "$12.5k", "$1.2m", zero, cents rounding.
- **`shared/lib/dates.test.ts`**: "9 Dec 2026", "9 Dec 2026, 14:30", and plain dates not shifting a day across time zones.
- **`features/*/schema.test.ts`**: each form's Zod rules give the same messages as the backend for missing and invalid fields.
- **`features/pipeline/pipeline.test.ts`**: column and board totals, the optimistic move and its roll-back, and working out the neighbours from a drop.
- **`features/dashboard/charts.test.ts`**: shaping the dashboard response for each chart, including empty data.
- **`shared/DataTable.test.tsx`**: search filters rows, clicking a heading sorts and reverses, the count updates, and an empty search shows the clear button.
- **`features/*/*Form.test.tsx`**: errors show next to the right field, the deal form fills in probability when the stage changes and lets it be typed over, an orphaned deal asks for an organization and contact, the contact list follows the chosen organization, the organization form suggests industries already used, and the activity form on a deal lists that deal's organization's contacts first.
- **`shared/ui/Money.test.tsx`**: shows "$12.5k" with "$12,500" on hover.
- **`shared/ui/ConfirmDeleteDialog.test.tsx`**: the wording for each record type with the counts it's given.
- **`features/activities/Timeline.test.tsx`**: newest first, stage changes shown smaller with no edit or delete, follow-up checkbox.

### End-to-end tests (Playwright with Chrome, `e2e/`)

Each test starts from fresh sample data and fails if the page logs a console error.

- **`startup.spec.ts`**: the app opens on the dashboard with sample data, every section in the sidebar loads with data, and the fonts load with requests to Google blocked. At 1024px wide, every page fits with no sideways scroll of the page (the pipeline board may scroll inside itself). (Criterion 1)
- **`organizations.spec.ts`**: add, search, sort, edit and delete an organization. A refused save shows the field message. The delete dialog says its contacts and deals will be kept, and afterwards they show "No organization". Changes are still there after a reload. (Criterion 2)
- **`contacts.spec.ts`**: the same for contacts, including adding a lead and a customer, and the status chips filtering the table. (Criteria 2 and 3)
- **`deals.spec.ts`**: the same for deals, including Late badges in the table and the delete dialog's wording about activities. (Criteria 2 and 4)
- **`record-pages.spec.ts`**: each page shows its linked records, and the organization page shows one timeline across its contacts and deals. (Criterion 3)
- **`pipeline.spec.ts`**: drag to another column changes stage and probability, and the Deals table shows both. Drag higher and lower within a column and the order is kept after a reload. Board and column totals change as soon as the card drops. Add a deal in a column and it starts at that stage. Move a late deal to Won and it gets 100%, today's date and loses the Late badge. The summary search narrows the cards. A card picked up with Space and moved with the arrow keys lands in its new place. A deal whose organization was deleted shows "No organization" on its card and can still be dragged. (Criterion 4)
- **`activities.spec.ts`**: log a call with a follow-up on a deal naming a contact. It shows in both timelines, newest first, and on the dashboard as upcoming. Mark it done and it leaves the dashboard. Stage changes appear in the timeline and recent activity. Edit and delete an activity. (Criterion 5)
- **`dashboard.spec.ts`**: the tiles match the sample data, the charts show 12 months ending this month, and marking a deal Won or adding a follow-up changes the figures after returning to the dashboard. (Criterion 6)
- **`persistence.spec.ts`**: changes survive a backend restart, and `npm run seed` brings back the sample data. (Criterion 2)

### Checked by hand

- Criterion 7: each screen next to the mockup 1 screenshots, following the brand.
- Criterion 8: a full walkthrough in Chrome as a salesperson would use it, every section and action, console open, with no errors. Result noted in `docs/STATUS.md`.

## 5. Spec coverage

Every ID in `docs/spec.md`, the phase that builds it, and what proves it. "By hand" means the Phase 9 check against mockup 1 and the walkthrough.

| ID | Requirement | Phase | Proof |
|---|---|---|---|
| C1 | Fonts bundled with `@fontsource` | 0 | `startup.spec.ts` (Google blocked) |
| C2 | Darker brand colours for small text | 0 | By hand |
| C3 | Stage colours | 0, 4 | By hand |
| C4 | Dragging an orphaned deal is never refused | 1, 7 | `test_validation.py`, `pipeline.spec.ts` |
| C5 | Leaving Won or Lost keeps the date | 1 | `test_rules.py` |
| C6 | Deal form offers the chosen organization's contacts; the activity form lists them first | 4 | `*Form.test.tsx` |
| C7 | Funnel counts the furthest stage reached | 3 | `test_dashboard.py` |
| C8 | "Today" is the local date, from `core/clock.py` | 1 | `conftest.py` fixed date, `dates.test.ts` |
| C9 | Seed dates are relative to the day it runs | 2 | `test_seed.py` |
| C10 | Won per month uses the close date | 3 | `test_dashboard.py` |
| SCOPE-1 | Light mode, 1280px and up, usable at 1024px | 9 | `startup.spec.ts` (1024px), by hand |
| DM-1 | Four tables, ids, timestamps, `ACCOUNTABLE_DB` | 1 | CRUD tests, `conftest.py` |
| DM-2 | Foreign keys on, `ON DELETE SET NULL` | 1 | `test_deletes.py` |
| DM-3 | Website check, `acme.com` saved as `https://acme.com` | 1 | `test_validation.py` |
| DM-4 | Industry suggestions | 4 | `*Form.test.tsx` |
| DM-5 | Money stored as cents | 1 | `test_deals.py`, `money.test.ts` |
| BR-1 | Stage probability, reset on stage change, typed value kept | 1, 4 | `test_rules.py`, `*Form.test.tsx` |
| BR-2 | Won and Lost close-date rule | 1 | `test_rules.py`, `test_pipeline_move.py` |
| BR-3 | `is_late`, Late badge, dark Raspberry date | 1, 5, 7 | `test_rules.py`, `deals.spec.ts`, `pipeline.spec.ts` |
| BR-4 | Stage-change entry on every stage change | 1, 6 | `test_pipeline_move.py`, `activities.spec.ts` |
| BR-5 | Card positions and renumbering | 1, 7 | `test_rules.py`, `pipeline.test.ts`, `pipeline.spec.ts` |
| BR-6 | New deal goes to the top of its column | 1, 7 | `test_pipeline_move.py`, `pipeline.spec.ts` |
| BR-7 | Stage changed in the form goes to the top of the new column | 1 | `test_pipeline_move.py` |
| BR-8 | Optimistic totals with roll-back | 7 | `pipeline.test.ts`, `pipeline.spec.ts` |
| BR-9 | Delete rules for each record type | 1 | `test_deletes.py` |
| BR-10 | Delete dialog with counts from delete-impact | 4, 5 | `ConfirmDeleteDialog.test.tsx`, `test_deletes.py`, e2e record specs |
| BR-11 | Orphan labels in tables, pages and cards | 5, 6, 7 | `organizations.spec.ts`, `pipeline.spec.ts` |
| BR-12 | Orphaned field required on the next edit | 1, 4 | `test_validation.py`, `*Form.test.tsx` |
| BR-13 | Follow-ups: overdue, upcoming, done | 1, 3, 6, 8 | `test_activities.py`, `test_dashboard.py`, `Timeline.test.tsx`, `activities.spec.ts` |
| BR-14 | Pydantic `422` plus matching Zod messages | 1, 4 | `test_validation.py`, `schema.test.ts` |
| API-1 | Organization endpoints, list with counts and open value | 1 | `test_organizations.py` |
| API-2 | Contact endpoints and status filter | 1 | `test_contacts.py` |
| API-3 | Deal endpoints with names and `is_late` | 1 | `test_deals.py` |
| API-4 | `PATCH /api/deals/{id}/move` | 1 | `test_pipeline_move.py` |
| API-5 | Delete-impact endpoint | 1 | `test_deletes.py` |
| API-6 | Activity endpoints, refuse `stage_change` | 1 | `test_activities.py` |
| API-7 | Follow-up done endpoint | 1 | `test_activities.py` |
| API-8 | `GET /api/dashboard` | 3 | `test_dashboard.py` |
| API-9 | `GET /api/health` | 0 | `startup.spec.ts` (waits on it) |
| API-10 | Money as dollars over the API | 1 | `test_deals.py` |
| UI-1 | Sidebar, page header, panels | 0 | By hand |
| UI-2 | Table search, sort, sticky heading, count, empty search | 4, 5 | `DataTable.test.tsx`, e2e record specs |
| UI-3 | Row actions, row opens the record, drawer form | 4, 5 | e2e record specs |
| UI-4 | Table columns | 5 | e2e record specs, by hand |
| UI-5 | Contact status chips with counts | 5 | `contacts.spec.ts` |
| UI-6 | Record pages | 6 | `record-pages.spec.ts` |
| UI-7 | Timeline entries | 6 | `Timeline.test.tsx` |
| UI-8 | Activity form | 4, 6 | `*Form.test.tsx`, `activities.spec.ts` |
| UI-9 | Pipeline columns, headers and cards | 7 | `pipeline.spec.ts`, by hand |
| UI-10 | Pipeline summary panel and card search | 7 | `pipeline.spec.ts` |
| UI-11 | Drag look, placeholder, Add deal in a column | 7 | `pipeline.spec.ts`, by hand |
| UI-12 | Keyboard moves | 7 | `pipeline.spec.ts` |
| UI-13 | Dashboard tiles and six panels | 3, 8 | `dashboard.spec.ts`, by hand |
| UI-14 | Chart titles, tooltips, empty states | 8 | `charts.test.ts`, by hand |
| UI-15 | Money, date and probability formats | 4 | `money.test.ts`, `dates.test.ts` |
| UI-16 | Hover shows the full amount | 4 | `Money.test.tsx` |
| VD-1 | Fonts and sizes | 0, 9 | By hand |
| VD-2 | Colours | 0, 9 | By hand |
| VD-3 | No gradients, no one-edge borders, plain labels | 0, 9 | By hand |
| SD-1 | Seed counts and mix | 2 | `test_seed.py` |
| SD-2 | Fixed random seed, same data on the same day | 2 | `test_seed.py` |
| SD-3 | Seeds on first start, reset without deleting the file | 2 | `test_seed.py`, `persistence.spec.ts` |
| CMD-1 | `npm run dev`, `npm test`, `npm run seed` | 0, 2 | `persistence.spec.ts`, every test run |
| CMD-2 | Same commands on Mac, Linux and Windows | 9 | By hand (risk 4) |
| CMD-3 | Setup steps in `docs/STATUS.md` | 9 | By hand |
| TS-1 | pytest, Vitest and Playwright, all under `npm test` | 0 onwards | Every phase ends with `npm test` passing |
| CRIT-1 | One command, lands on the dashboard with data | 0, 2 | `startup.spec.ts` |
| CRIT-2 | Add, search, sort, edit, delete, persist, validate, reset | 1, 2, 5 | `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`, `persistence.spec.ts` |
| CRIT-3 | Status filter, linked records, organization timeline | 5, 6 | `contacts.spec.ts`, `record-pages.spec.ts` |
| CRIT-4 | Pipeline drag, probability, order, totals, late, Won | 1, 7 | `pipeline.spec.ts`, `deals.spec.ts` |
| CRIT-5 | Timelines, follow-ups, stage entries | 1, 6 | `activities.spec.ts` |
| CRIT-6 | Dashboard figures, 12 months, reacts to changes | 3, 8 | `dashboard.spec.ts` |
| CRIT-7 | Brand and a striking dashboard | 9 | By hand |
| CRIT-8 | Walkthrough in a real browser, no console errors | 9 | By hand |

### Checking coverage

Run this from the repo root. It lists any spec ID missing from this table, and prints nothing when every ID is covered.

```
grep -oE '\[(C|SCOPE|DM|BR|API|UI|VD|SD|CMD|TS|CRIT)-?[0-9]+\]' docs/spec.md | tr -d '[]' | sort -u > /tmp/spec_ids
grep -oE '^\| (C|SCOPE|DM|BR|API|UI|VD|SD|CMD|TS|CRIT)-?[0-9]+ ' docs/changes/mvp/plan.md | tr -d '| ' | sort -u | comm -23 /tmp/spec_ids -
```
