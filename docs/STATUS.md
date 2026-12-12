The MVP is built: all phases in `docs/changes/mvp/plan.md` are done and `npm test` passes. See "Running it" below.

- Checks (12 Dec): `npm run check` runs Prettier, ESLint (recommended TypeScript, React Hooks and jsx-a11y rules), `tsc`, `ruff format`, `ruff check`, `ty`, a complexity limit of 15 per function, gitleaks over the files and git history, then `npm test` with 80% unit test coverage. `npm run check:quick` skips the end-to-end tests, and `npm run format` fixes the formatting. `AGENTS.md` now says to run `npm run check`. Fixed what the checks found, with no rule weakened:
  - Backend: routes take the connection as `Conn` (an `Annotated` dependency) instead of `Depends()` in every default; inserts get the new id with `RETURNING`, so it can't be `None`; exception handlers are passed to `FastAPI(...)`; `itertools.pairwise`; unused names; the executable bit removed from the Python files; formatting.
  - Frontend: forms focus their first field with React Hook Form's `setFocus` instead of `autoFocus`; `useWatch` instead of `watch()` (React Compiler friendly); `deleteMessage` and `ActivityForm` split up to stay under the complexity limit; the drawer and dialog backdrops are marked `role="presentation"` (Escape closes them from the keyboard); pipeline cards state the `role="button"` and tab stop dnd-kit gives them; formatting.
  - Frontend unit coverage went from 43% to 92% with page tests that render the real routes against a fake API (`frontend/src/test/app.tsx`). `App.tsx` now exports its `routes` for this.
  - Result: pytest 102 (98.5% coverage), Vitest 144 (91.8% statements), Playwright 38, all checks pass.
  - Not changed, worth a look: `EmptyState`, `useRefreshAll` and the `useDelete{Organization,Contact,Deal,Activity}` hooks are never used (`docs/STANDARDS.md` says to delete unused code).
- Docs reorganized (11 Dec): the MVP's `intent.md` and `plan.md` moved to `docs/changes/mvp/`. `docs/spec.md` now describes the whole product as it is today (problem statement, decisions, every requirement ID kept) and is the source of truth. Each future change gets `docs/changes/<branch name>/` with its own intent and plan. `AGENTS.md` and `docs/REVIEW.md` updated to match. No code changed.
- Intent: `docs/changes/mvp/intent.md` reviewed and clarified (delete behaviour, stage probabilities, Won/Lost handling, required fields, dashboard range, sample data size). No code yet.
- Spec: `docs/spec.md` written and its concerns agreed. `docs/TECH_STACK.md` updated with the chosen libraries, ports and database path. No code yet.
- Mockups: three dashboard and pipeline designs in `docs/mockups/`. Mockup 1 (`1-calm`) is chosen, and `docs/spec.md` section 5 now follows it.
- Plan: `docs/changes/mvp/plan.md` written (files, phased order of work, risks, proof). No code yet.
- Traceability: every requirement in `docs/spec.md` has an ID (74 in all). Each phase in `docs/changes/mvp/plan.md` lists the IDs it delivers, and plan section 5 maps every ID to a phase and a proof, with a command that lists any ID left out. Gaps found and fixed in the plan: 1024px check, industry suggestions, hover for full money figures, activity form contact order, form stage change going to the top of the column, orphan labels on cards, organization list counts, pipeline search, keyboard moves, and six dashboard panels (not five). No code yet.
- Structure: the backend and frontend in `docs/changes/mvp/plan.md` (section 1) and `docs/spec.md` (section 8) are now grouped by feature (organizations, contacts, deals, activities, pipeline, dashboard), with `core/` and `shared/` for what features share. This is so features like sign-in can be added later without spreading changes across shared files. No code yet.

## Running it

The same commands work on Mac, Linux and Windows.

1. Install [Node.js](https://nodejs.org) 22.12 or later (Vite 8 needs it), [uv](https://docs.astral.sh/uv/), and Google Chrome (the end-to-end tests drive the installed Chrome).
2. From the repo root: `npm install` (uv sets up Python 3.12 and the backend packages on first run).
3. `npm run dev`, then open http://localhost:5173. The backend runs on port 8000.

Other commands:

- `npm test`: pytest, then Vitest, then Playwright. Fails if any fail. It uses its own ports (8001, 5174) and database (`e2e/.data/test.db`), so it can run beside `npm run dev`.
- `npm run seed`: puts the sample data back (empties and refills the tables; the file stays).
- `npm run check`: every check, then `npm test`. Needs [gitleaks](https://github.com/gitleaks/gitleaks) installed (`brew install gitleaks`). `npm run check:quick` skips the end-to-end tests; `npm run format` fixes the formatting.

If tests hang or fail with `ETIMEDOUT` or `ECANCELED` reading files in `node_modules`, OneDrive has made those files online-only. Run `rm -rf node_modules frontend/node_modules && npm ci` to get local copies back.

The database is `backend/data/accountable.db`, created and filled with sample data on first start. To keep it somewhere else, set `ACCOUNTABLE_DB` to a file path before `npm run dev`. That is worth doing if the repo sits in a synced folder like OneDrive, which can swap the file while the app is using it.

## Build progress

- Phase 0 (skeleton): root npm workspace with `dev`, `test` and `seed` scripts, uv project, FastAPI app with `/api/health`, Vite + React app with brand tokens, bundled fonts, sidebar and empty pages for all five sections. `npm test` runs pytest, Vitest and Playwright (1 + 1 + 2 passing).
- Phase 1 (backend data and rules): tables, clock, stage rules, card positions, and the organization, contact, deal and activity APIs with delete rules, delete impact, `PATCH /move`, follow-ups and stage-change entries. Validation errors come back as `422` with `{"errors": {field: message}}`. 82 backend tests passing.
- Phase 2 (sample data): `backend/app/seed/` builds 15 organizations, 40 contacts, 43 deals, 80 activities and believable stage-change history, all dated relative to today with a fixed random seed. A new database is seeded on start, and `npm run seed` empties and refills the tables without deleting the file.
- Phase 3 (dashboard API): `GET /api/dashboard` returns the four tiles, 12 months of won and lost, pipeline by stage, the funnel (furthest stage reached, deals created in the last 12 months), follow-ups (overdue, and upcoming in the next 14 days) and the latest 10 activities.
- Phase 4 (frontend building blocks): API client (422 replies become field errors), query keys, money and date formatting, stage colours, `DataTable` (TanStack Table 9), drawer, delete dialog with counts, badges, `Money` with the full figure on hover, and the organization, contact, deal and activity forms with Zod rules that use the backend's messages.
- Phase 5 (tables): Organizations, Contacts (with status chips) and Deals pages with search, sort, add and edit in a drawer, delete with the counted dialog, field messages, orphan labels and Late badges.
- Phase 6 (record pages and activities): organization, contact and deal pages (details with Edit and Delete, linked records, timeline). The organization page has one timeline across its contacts and deals. Log, edit and delete activities from a timeline, and tick follow-ups done.
- Phase 7 (pipeline): drag-and-drop board with six columns, column totals, a summary panel with search, Add deal per column, keyboard moves (Space, arrows, Space), and totals that change on drop and roll back with a message if the save fails.
- Phase 8 (dashboard): four tiles, revenue line and won/lost bars (Recharts) with exact-dollar tooltips, open pipeline by stage, sales funnel, follow-ups (overdue first, tick Done) and recent activity, each with an empty state. Fixed the seed so no activity is dated later than the moment it runs.
- Phase 9 (finish): compared with the mockup 1 screenshots; checked every page at 1280px and 1024px (the pipeline board and tables scroll inside themselves at 1024px, the page never scrolls sideways, and `startup.spec.ts` checks this). On a clean copy, `npm install`, `npm test` and `npm run seed` all worked first time. The coverage check in `docs/changes/mvp/plan.md` section 5 reports no missing spec IDs.
- Walkthrough (criterion 8): a scripted pass in Chrome through every section and action (dashboard tooltip, Log activity and Add deal with their field messages, ticking a follow-up, add/search/sort/edit/delete for each record type, contact status chips, logging, editing and deleting activities, drag and keyboard moves on the board, search, Add deal in a column, the not-found page), recording the console and network throughout. It found one bug, now fixed and tested: deleting from a record page re-requested the deleted record's delete counts (a 404). The final pass had no console errors or failed requests apart from the deliberate visit to a missing record. A by-hand pass by a person is still worth doing.
- Final result: `npm test` passes: pytest 98, Vitest 91, Playwright 38. Checked it exits 1 when a test fails (later suites are skipped) and 0 when all pass. `AGENTS.md` now tells agents to run it.
- Mockup check (11 Dec): compared the running app with mockup 1 at 1440px using Playwright. Found and fixed:
  - Blank pages in `npm run dev`. Cause: the project is in OneDrive, which renamed Vite's freshly built `frontend/node_modules/.vite/deps` folder to `deps 2`, so every dependency request got a 504 "Outdated Optimize Dep". Vite's `cacheDir` now lives in the system temp folder, one per port (`accountable-vite-5173`, `-5174`), which also stops the dev and e2e servers rebuilding each other's cache.
  - Dashboard "Log activity" used the `plain` button; the mockup has the white `ghost` button. Changed.
  - Expected differences left as they are: the data (seed data vs mockup samples) and "Add deal" on the Won and Lost columns (spec UI-11 asks for it on every column).

## Review findings (11 Dec)

A review of the `mvp` branch against `docs/REVIEW.md` found these. All five are fixed and `npm test` passes: pytest 102, Vitest 96, Playwright 38.

1. **Important. Dashboard counts a Won deal dated in the future as won this month.** `dashboard/figures.py` picked Won and Lost deals for the tiles with no upper date bound, so a Won deal edited to a future close date showed in "Revenue won", "this month", "Deals won" and the win rate, but not in the monthly chart. Status: Fixed: the tiles only count deals closed up to today; test in `test_dashboard.py`.
2. **Important. A typed probability could be overwritten when the stage also changed.** `deals/rules.py` kept a sent probability on a stage change only if it differed from the saved one. Changing Qualified (25%) to Proposal in the form and typing 25 saved 50%. Status: Fixed: the form sends `probability_typed` when the probability was typed by hand, and the backend keeps a sent value on a stage change only when that flag is set (otherwise the new stage's default wins, as before for drags and round-tripped API bodies). Tests in `test_rules.py`, `test_pipeline_move.py` and `DealForm.test.tsx`.
3. **Minor. A very large deal value gave a 500.** Neither Pydantic nor Zod had an upper limit, so `1e30` overflowed SQLite's integer and the user saw "Something went wrong" instead of a field message. Status: Fixed: values are limited to $1,000,000,000 in Pydantic and Zod, with the message "Enter a value from $0 to $1,000,000,000"; tests in `test_validation.py` and `schema.test.ts`.
4. **Minor. The delete dialog used activity wording when its counts failed to load.** `shared/ui/DeleteFlow.tsx` drew the error state as "Delete activity" for every record type. Status: Fixed: the dialog now takes its kind and text, so the error state says "Delete organization" / "Delete Acme Ltd?" with the Delete button disabled; test in `DeleteFlow.test.tsx`.
5. **Minor. Stray `test-results 2/.last-run.json` committed** (a OneDrive duplicate of Playwright's folder). Status: Fixed: removed, and `.gitignore` now ignores `test-results*/`.
