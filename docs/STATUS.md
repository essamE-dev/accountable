The MVP is built: all phases in `docs/changes/mvp/plan.md` are done and `npm test` passes. See "Running it" below.

- Sign-in, search and the user menu (15 Dec, branch `multi-user`, `docs/changes/multi-user/plan.md`): all four phases are built, apart from the steps that need the person's accounts. Everyone signs in, records show who added and last changed them, the top bar finds any record by name, and the menu under your initials has the theme (Light, Dark or System) and "Sign out". `npm run dev` is now local mode, with made-up teammates and no settings needed. `npm start` is the team's app on Supabase.
  - Result: `npm run check` passes, with and without Supabase settings in the environment: pytest 254 (99% coverage), Vitest 256 (93% statements), Playwright 56.
  - Checked on a temporary local Postgres: the migrations match `tables.py`, row-level security is on for every table, a made-up role with Supabase's default rights reads no rows, a £1,000,000,000 deal saves, records can be added, moved and deleted, search ignores the case of "Élan", a restart keeps everything, and only one of two copies starting together fills the database.
  - Checked `render.yaml`'s own build and start commands on a clean copy, then the built app in Chrome against a stand-in for Supabase's sign-in: a wrong password, two people seeing each other's changes, a token renewed, a renewal refused, and signing out in two tabs. That found and fixed one bug (plan, section 5).
  - ui-check went over every page in both modes: nothing broken or off-brand. The search box now narrows at 1024px and the "Added by" lines use the normal text colour. Left alone, because they were there before: on the board, a "Late" badge can stick out of its card at 1280px and below, and recent activity shows dates without the year.
  - **Still to do, with the person:** the first run on Supabase (see "Setting up Supabase"), the checks in TS-4, then merge, Render and CRIT-15.
  - Reviewed against `docs/REVIEW.md` by the `reviewer` subagent. Its one real Important finding and two nits are fixed (plan, section 5). Not changed: one requirement ID on several bullets in the same file, which is how the spec has always been written; and key lookups for unknown tokens, which PyJWT already limits to one every 30 seconds. Left for later: each letter typed in the top bar's search asks the backend, which reads every name. That's fine for a few hundred records, and would need a short pause or a database search for many thousands.
  - gitleaks now skips `test-results/`, agreed with the person. A failed end-to-end run leaves recordings there with local mode's made-up tokens, which were reported as a leaked secret until the next passing run.
  - Harness improved: the ui-check screenshot hook forced names that now land in the repo root, so it asks for `.playwright-mcp/` in the name.
  - Reviewed a second time by the `reviewer` subagent: nothing Important. Its two nits needed no change. The seed can't date a change before the record was added, because every record that can be edited is added by 17:45 the day before. The cost of the search was already left for later, above.
  - Harness improved again (15 Dec, `docs/IMPROVE.md`). `npm run check` passes.
    - Tests that passed without testing anything came up twice on this branch (the 1024px test and the two "answers late" tests). `AGENTS.md` now says to see each new or changed test fail first, and the Bugs pass in `docs/REVIEW.md` looks for this.
    - Both reviews raised points that needed no change, and the second repeated one already settled here. `docs/REVIEW.md` now says to prove a finding, and to check it against this file and the plan, before reporting it.
    - `docs/TECH_STACK.md` now lists the subagents' own hooks. `docs/IMPROVE.md` now says to check the review's findings, where to look for past mistakes, what to compare the documents with, and to run the checks.
    - Suggested to the person, still open from 13 Dec: in `docs/STANDARDS.md`, replace "usually 4 spaces" with "as Prettier and ruff format it", and correct "guideliness" and "seperation".

- Migrations (15 Dec, branch `multi-user`, phase 1 of `docs/changes/multi-user/plan.md`): the app now changes its tables with Alembic when it starts, and `value_cents` is now `value_pence`. An existing local database is upgraded by the next `npm run dev` or `npm run seed`, and keeps its records. Going back to a version of the app from before this needs a new database. The plan also makes the case for three more dependencies (psycopg, PyJWT, `@supabase/auth-js`), which are approved and get installed in the phases that use them. The plan now covers the whole change: files grouped by part so agents can build at the same time, four phases, risks and proof. The next step is phase 1, step 2.
  - Checked: a database made by the previous commit's code gave identical API replies after upgrading (43 deals, 166 linked activities). The migrations also ran on a temporary local Postgres and matched `tables.py`. They haven't run on Supabase, and must not until they switch on row-level security (DM-9).
  - The new tests were shown to fail without the transaction, and with Alembic's usual SQLite method, which unlinks activities from their deals.

- Currency changed from US dollars to pounds sterling (15 Dec, branch `multi-user`), in the code, the tests and the spec. Amounts weren't converted: a $12,500 deal is now £12,500. The Deals icon in the sidebar is a pound sign, and the deal form accepts "£12,500" but refuses "$12,500". `docs/changes/mvp/`, the mockups and older notes in this file still say dollars, as history.

- Spec for sign-in, search and the user menu (15 Dec, branch `multi-user`): `docs/spec.md` and the area files describe the product with `docs/changes/multi-user/intent.md` built. New area files: `accounts.md` (sign-in, people, user menu, who added what) and `search.md`. The sidebar's Dark mode switch (UI-17) is retired. `docs/TECH_STACK.md` and the `ui-check` agent describe the app with the change too. Only the migrations are built so far; the "Running it" steps below describe the app as it runs now, and are updated as the rest is built.

- Spec split by area (14 Dec, branch `multi-user`): `docs/spec.md` is now a short summary (problem, users, constraints, not built yet, scope) with an index, and the detail moved into one file per area in `docs/specs/`: `shared.md`, `organizations.md`, `contacts.md`, `deals.md`, `pipeline.md`, `activities.md`, `dashboard.md`, `design.md`, `platform.md` and `testing.md`. The text and every requirement ID are unchanged; only cross-references such as "section 5" now name the file. Checked against the old file: every ID and every line is still there, apart from those pointers. `AGENTS.md` says to read `docs/spec.md` first, then only the area files a change touches, and to keep every affected spec file up to date in the same change. `docs/REVIEW.md`'s spec passes and the `reviewer` and `ui-check` agents now cover the area files. The ID coverage command in `docs/changes/mvp/plan.md` still greps `docs/spec.md` alone; it's history and was left as it is. No code changed.

- Dark mode (12 Dec, branch `dark-mode`, `docs/changes/dark-mode/plan.md` phases 0 to 4 done): a "Dark mode" switch at the bottom of the sidebar turns the whole app dark at once, remembered in `localStorage` and applied by an inline script in `index.html` before the first paint. Every colour is now a token named by use in `shared/styles/tokens.css`, with the dark values in one `:root[data-theme="dark"]` block. Stage, status, activity icon and chart colours point at tokens. A new check (`scripts/check-colours.mjs`, part of `npm run check`) fails on any colour value outside `tokens.css`. Screenshots of the dashboard and pipeline in both modes are in `docs/changes/dark-mode/`.
  - Result: `npm run check` passes. pytest 102 (99% coverage), Vitest 177 (92% statements; new: `theme.test.ts`, `ThemeToggle.test.tsx`, `tokens.test.ts`, a Sidebar test), Playwright 42 (new: `theme.spec.ts`). The colour check was shown to catch hex, `rgba()` and `hsl()` values; the contrast test fails if dark Raspberry text goes back to `#EF476F` (3.3:1 on the columns); and the no-flash e2e test fails if the inline script runs late.
  - Light mode compared pixel for pixel with screenshots taken before the change (22 pages and states at 1440px): the same apart from the toggle, the form's "When" field (it shows the current time), and anti-aliasing noise of at most 10/255 on a few pixels. A 106-pixel shift on the pipeline at the same level also appears with the original code, so it isn't from this change.
  - Checked by eye in dark mode with the console open: all five sections, record pages, the drawer, the delete dialog, field messages, the failed-move notice, chart and money tooltips, row hover, an empty search, dragging a card, and keyboard focus on the switch. No console errors or warnings.
  - Changed after review: the toggle was a button whose label swapped to "Light mode" with `aria-pressed`, which a screen reader announced as "Light mode, pressed" while dark mode was on. It's now a switch (`role="switch"`, `aria-checked`) with the fixed label "Dark mode", a moon icon and an on/off track (Sea Green when on). UI-17 in the spec, the plan and the tests follow it, and `tokens.test.ts` checks the switch's states at 3:1 (WCAG 1.4.11). The decision in `intent.md` now says black panels on `#04232E`, as the spec and the brand do.
  - Different from the plan: more tokens than it lists (`--sunken`, `--hover`, `--track`, `--card-lifted`, `--selected`, `--tip`, `--column-button`, the chart and legend tokens), each needed to keep light mode identical while giving dark its own value. In dark mode the lifted card is a shade lighter than the black cards (`#0B3140`), since a shadow doesn't show on black; tooltips stay Midnight with Sea Mist text; the drawer and dialog backdrop is Midnight at 60%, which sets the black panels apart where a black backdrop wouldn't. The unused `text` field in `stages.ts` and the unused `--mist-ink`, `--midnight` and `--white` tokens were deleted. The no-flash test reads `<html>` at readyState "interactive", because module scripts run before `DOMContentLoaded`. After review, spec UI-11 and UI-18 and the plan were updated to describe the Midnight tooltips, the backdrop and the lighter dragged card in dark mode.
  - `tokens.test.ts` holds dark mode to 4.5:1 for every text pair, and light mode to the pairs decision C2 states. Light mode can't meet 4.5:1 everywhere without changing how it looks, which the intent rules out. Pairs under 4.5:1 in light mode today, unchanged: muted text on the page, panels and columns (3.9 to 4.3), links on the page (4.41, the "All deals" back link), the call icon (4.23), chart axis labels (about 3.6), the sidebar's "Local data" line (4.0, both modes), and white 12px badge text on Cerulean and Raspberry (3.96 and 3.62, where C2 asks for the darker fills).
  - Next: `docs/changes/light-mode-contrast/intent.md` proposes fixing those light-mode gaps as their own change, once this branch is merged.
  - Harness improved (13 Dec, `docs/IMPROVE.md`):
    - The Stop hook (`.claude/hooks/stop-check.mjs`) ran `npm run check:quick` from the session's working folder, so it failed with "Missing script" when the session had moved into `frontend/`. It now runs from `$CLAUDE_PROJECT_DIR`. Tested by running the hook from `frontend/`: it passed.
    - The review found decisions made while building (Midnight tooltips, the dark backdrop, the lighter dragged card, the no-flash test's timing) noted in STATUS but missing from the spec and plan. The same gap came up earlier on this branch with the intent's panel colours. `AGENTS.md` now says to update `spec.md` and `plan.md` in the same step as the build departs from them, and the "Described by spec.md" pass in `docs/REVIEW.md` checks STATUS's notes against both.
    - `AGENTS.md`'s list of checks now includes the colour check. `docs/IMPROVE.md` now looks at hook and check failures too, fixes harness faults the first time, and records what changed here.
    - Suggested to the person, not made: `docs/STANDARDS.md` says to indent with "usually 4 spaces", but Prettier and ruff set 2 spaces for the frontend and 4 for the backend, so it could say "as Prettier and ruff format it". It also has a typo, "guideliness".

- Subagents (13 Dec, branch `subagents`): two project subagents in `.claude/agents/`, both on Sonnet. `reviewer` reviews the branch against `docs/REVIEW.md` and reports findings by severity. It has Read, Grep, Glob and Bash, with no Edit or Write. A PreToolUse hook in its frontmatter (`.claude/hooks/reviewer-read-only.mjs`) lets through only read-only shell commands: git diff, log, show, status, merge-base, rev-parse, ls-files and blame, `git branch --show-current`, grep, rg, ls, cat, head, tail, wc, find, cd, pwd and echo, alone, piped or chained. It refuses anything else, redirection to a file (only `2>/dev/null` and `2>&1` are allowed), command substitution, subshells, `git -c`, `--output`, and `find -delete`/`-exec`. The reason goes back to the agent. Tested against 20 commands: 7 allowed, 13 refused as expected. `ui-check` checks the running app with the Playwright MCP server in light and dark mode against the brand skill and the spec. It has only Read, Grep, Glob and Playwright tools, and saves its screenshots in `.playwright-mcp/`. A PreToolUse hook in its frontmatter (`.claude/hooks/ui-check-screenshot-name.mjs`) refuses any screenshot name containing `/`, `\` or `..`, so screenshots can only land in `.playwright-mcp/`. Tested against 6 inputs: a plain name and no name allowed, 4 path names refused. It keeps `browser_evaluate` (used to read computed styles), which could in principle send requests that change data; that is left to the agent's rules, since a content filter on the JavaScript would be easy to get around. Neither agent has been run yet.
- CI (12 Dec): `.github/workflows/ci.yml` runs one job, `check`, on every push to any branch: gitleaks first, then Node, uv and `npm run check`. No secrets. Since 13 Dec it runs `npm run check:quick` instead, leaving out the end-to-end tests (they run locally with `npm run check`), and no longer uploads the Playwright HTML report. Playwright still writes that report locally, to the git-ignored `playwright-report/`. Checked with actionlint and a local e2e run (38 passed, report written); not yet run on GitHub.
- Hooks (12 Dec): a lefthook pre-commit hook (format staged files, then ESLint, `tsc`, `ruff check`, `ty` and gitleaks on the staged changes; no tests) and two Claude Code hooks in `.claude/settings.json`: a Stop hook that runs `npm run check:quick` and sends a failure back to fix once per turn, and a PreToolUse hook that refuses changes to `.env`. Tested: commits in a throwaway copy of the repo (badly formatted files were committed formatted; an ESLint error, a type error and a GitHub token were each refused), the `.env` hook against 14 file and shell cases plus real Write and Bash calls, and the Stop hook passing, blocking with the failure, and letting the second stop through.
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
3. `npm run dev`, then open http://localhost:5173 and press "Sign in". A made-up teammate's details are already filled in. The backend runs on port 8000. This is local mode: it needs no settings, and never touches the team's data.

Other commands:

- `npm test`: pytest, then Vitest, then Playwright. Fails if any fail. It uses its own ports (8001, 5174) and database (`e2e/.data/test.db`), so it can run beside `npm run dev`.
- `npm run seed`: puts the sample data back in the local database (empties and refills the tables; the file stays). It can't touch the team's data.
- `npm start`: builds the app and runs it the way Render does, on http://localhost:8080, with the settings in `.env`. **It works on the team's real data.** See "Setting up Supabase".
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

## Setting up Supabase

Once, for the team's app. None of this has been done on the real project yet.

1. In the project's JWT signing keys settings, check that the current key is ES256 or RS256. If it's the older shared secret (HS256), migrate to the new signing keys first, or every sign-in will be refused.
2. In the Authentication settings, turn off "Allow new users to sign up". The publishable key is public, so without this anyone could make an account.
3. Add two people (see "Managing people in Supabase").
4. Copy `.env.example` to `.env` and fill in the three settings. For `DATABASE_URL` use the **Session pooler** address, with the database password in it. The direct address doesn't work from Render.
5. Run `npm start`. The first start makes the tables and adds the sample data. Open http://localhost:8080 and sign in.
6. Do the checks in TS-4 (`docs/specs/testing.md`). To check that the publishable key alone reads nothing, run this for each of `people`, `organizations`, `contacts`, `deals`, `activities` and `alembic_version`. Each should give `[]` or an error, never any records:

   ```
   KEY=your-publishable-key
   curl "https://your-project.supabase.co/rest/v1/people?select=*" -H "apikey: $KEY"
   ```

## Deploying to Render

Once, after Supabase is set up and the change is merged to `main`.

1. In `render.yaml`, check `region`. It should be the one nearest the Supabase project's, and can't be changed later.
2. In Render, choose New, then Blueprint, and pick this repo. Render reads `render.yaml` and asks for the three settings: give it the same values as in `.env`.
3. When it's live, do the checks in CRIT-15 (`docs/specs/testing.md`): two people sign in and see each other's changes after a refresh, opening `/deals/3` directly works, and the dashboard shows the UK's date.

After that, each push to `main` deploys once CI passes. The free plan sleeps after 15 minutes without visits, and the next visit takes about a minute.

## Managing people in Supabase

For whoever manages Accountable. This applies to the team's app; local mode has its own made-up teammates. The SQL hasn't been run against the project yet, so try it on a test user first.

**Add a person**

1. In Supabase, open Authentication, then Users, and add a user with their email and a password. Tick the option to confirm the user automatically, so no email is needed.
2. Set their display name. Open the SQL Editor, put in their name and email, and run:

   ```sql
   update auth.users
   set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
     || jsonb_build_object('display_name', 'Maya Torres')
   where email = 'maya@example.com'
   returning email, raw_user_meta_data ->> 'display_name' as display_name;
   ```

   It should return one row with the new name. No rows means the email doesn't match a user. The name shows in Accountable the next time they sign in. Without a name, Accountable shows their email.

**Give someone a new password**

Don't remove and add them again: they'd get a new ID. In the SQL Editor, run this, then pass the password on privately:

```sql
update auth.users
set encrypted_password = extensions.crypt('new-password-here', extensions.gen_salt('bf'))
where email = 'maya@example.com'
returning email;
```

Clear the query afterwards, so the password isn't left in the editor.
