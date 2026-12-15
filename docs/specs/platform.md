# Spec: sample data, project layout, commands and deployment

How Accountable is laid out, run, reset and deployed, and the sample data it starts with. Part of the spec; the summary and index are in `docs/spec.md`. The stack is in `docs/TECH_STACK.md`.

## Decisions

- **[C9] Sample data doesn't go stale.** The seed builds every date relative to the day it runs, so after `npm run seed` the data always covers the last 12 months up to today. On Supabase the sample data is dated from the day the app first started there.
- **[C13] Local mode never touches Supabase.** `npm run dev`, the tests and ui-check run in local mode: a SQLite database on this computer, and sign-in as a made-up teammate with a made-up password. The two always go together. Local mode ignores the Supabase settings even when they're in `.env`, and the local sign-in never works on the team's data. Local mode has to be asked for, with `ACCOUNTABLE_MODE=local`, which `npm run dev`, `npm run seed` and the tests set. Without it the app uses Supabase, and it refuses to start in local mode on Render.
- **[C18] The reset is for local data only.** `npm run seed` would delete the whole team's work if it ran on Supabase, so it only ever resets the local database. There's no command that resets the team's data.

## Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts. [SD-2] Made by `backend/app/seed/`. All dates are relative to the day it runs. It's random but with a fixed seed, so it's the same every time on the same day, which the tests depend on. No activity is dated later than the moment it runs.

- [SD-1] 15 organizations across at least six industries (software, manufacturing, healthcare, retail, logistics, professional services), with realistic made-up names and websites.
- [SD-1] 40 contacts: about 15 leads, 10 qualified, 15 customers, each at one of the organizations.
- [SD-1] 43 deals: 18 open (3 to 5 at each open stage, at least 3 of them late) and 25 closed (about 17 Won and 8 Lost), with close dates spread over the past 12 months so every month has at least one. That gives the won and lost chart and the revenue chart real shape. Values from £2,000 to £120,000.
- [SD-1] 80 activities over the past 12 months, a mix of notes, calls and emails, some on a contact only, some on a deal only, some on both. About 8 with follow-ups due in the next two weeks and 4 overdue.
- [SD-1] Stage-change entries for every deal that has moved past New, in a believable order, so the funnel and timelines look real.

- [SD-4] Three made-up teammates, Maya Torres, Daniel Osei and Rebecca Lindqvist, with `example.com` emails, who between them added and last changed all of it. In local mode they can sign in. On Supabase they're only names on the sample records, and nobody can sign in as them.

[SD-3] The seed runs on its own when the database is new, and `npm run seed` empties the local tables and fills them again with the sample data, without deleting the file, so it works while the app is running.

[SD-5] A database is new if it had no Accountable tables before this start; anything else in it, such as Supabase's own tables, doesn't count. That's the same on SQLite and Supabase, so a team that deletes all the sample records never gets them back on a restart. Records added after the seed get the next free ID on both.

## API

| Method and path | What it does |
|---|---|
| `GET /api/health` | [API-9] Used by the dev script, the tests and Render to tell that the backend is up. No token needed |

## Project layout and commands

```
package.json            npm workspaces (frontend), root scripts
pyproject.toml, uv.lock Python project for the backend
backend/app/            FastAPI app, grouped by feature
  main.py               app, routers, health, seed on first start
  core/                 config, database engine, tables, migrate, clock, errors
  accounts/             checking tokens, people, config and local sign-in
  search/               the top bar's search
  organizations/        routes, schemas, service (one folder per feature,
  contacts/, deals/,     each with its own routes, schemas and queries;
  activities/            deals/ also has rules.py and positions.py)
  dashboard/            route and figures
  seed/                 sample data
backend/migrations/     database migrations
backend/tests/          pytest
frontend/src/           React app, grouped by feature
  app/                  start-up, routes, providers
  shared/               API client, layout, UI parts, DataTable, lib/ (money, dates, stages), styles (colour tokens for both modes), theme (Light, Dark and System)
  features/             organizations, contacts, deals, activities, pipeline, dashboard,
                        accounts (sign-in, user menu), search:
                        each with its pages, form, Zod schema, and API types and hooks
render.yaml             how Render builds and runs the app
e2e/                    Playwright tests
docs/                   spec, tech stack, status, review policy, mockups
docs/specs/             the spec's area files (docs/spec.md is the summary and index)
docs/changes/<branch>/  one folder per change: its intent.md and plan.md
```

`shared/` holds only what two or more features use, and never imports from a feature. The app's code that differs between SQLite and Postgres is all in `backend/app/core/db.py`; migrations may differ where they have to.

Frontend libraries: React Router (pages), TanStack Query (loading and saving data), TanStack Table (tables), dnd-kit (pipeline), Recharts (charts), React Hook Form with Zod (forms), Lucide (icons), `@fontsource` packages (fonts). Sign-in uses `@supabase/auth-js`. Backend: FastAPI, SQLAlchemy Core, Alembic (migrations), psycopg (Postgres), PyJWT (checking tokens), Pydantic, Uvicorn.

[CMD-2] Commands, the same on Mac, Linux and Windows:

- [CMD-1] `npm run dev` runs Accountable in local mode (C13), with no settings and no internet needed. It runs `uv run` for the backend on port 8000 and Vite on port 5173 together (with `concurrently`). Vite forwards `/api` to the backend. Open `http://localhost:5173`.
- [CMD-1] `npm test` runs pytest, then Vitest, then Playwright, and fails if any fail or if unit test coverage of the backend or the frontend is below 80%. It uses its own ports (8001, 5174) and database, so it can run beside `npm run dev`.
- [CMD-1] `npm run check` runs every check and fails if any fails: Prettier, ESLint (recommended TypeScript, React Hooks and accessibility rules) and `tsc` for the frontend; a check that no colour value appears in `frontend/src` outside `tokens.css` (`scripts/check-colours.mjs`, see VD-4); `ruff format`, `ruff check` and `ty` for the backend; a cyclomatic complexity of at most 15 per function (ESLint `complexity`, ruff `C901`); gitleaks across the files and git history, allowing the git-ignored `.env` and `test-results/` (recordings of failed end-to-end tests, which hold local mode's made-up tokens); then `npm test`. `npm run check:quick` runs the same without the end-to-end tests.
- [CMD-1] `npm run format` fixes the formatting (Prettier for the frontend, `ruff format` for the backend).
- [CMD-1] `npm run seed` resets the local database to the sample data (C18).
- [CMD-4] `npm start` builds the frontend and runs the app the way Render does, against Supabase, with the settings in `.env`. Open `http://localhost:8080` (`PORT` changes it). It works on the team's real data, and its migrations change the real database.

[CMD-3] `docs/STATUS.md` has the setup steps (install Node and uv, `npm install`, `npm run dev`), and the steps for Supabase (switching off sign-ups, adding a person, setting their display name and giving them a new password) and Render.

## Settings

[CMD-5] Outside local mode the app needs three settings. They're in `.env` on a computer (git-ignored) and entered in Render's dashboard there. If any is missing, the app stops at start-up and names it, without printing any values. The connection to the database is always encrypted, unless `DATABASE_URL` sets its own `sslmode`.

| Setting | What it is |
|---|---|
| `DATABASE_URL` | The Postgres connection string, with its password. Secret: only the backend ever has it |
| `SUPABASE_URL` | The Supabase project's address |
| `SUPABASE_PUBLISHABLE_KEY` | The key the browser uses to sign in. Public by design |

## Deployment

[CMD-6] Accountable runs on Render's free plan as one web service, at its `onrender.com` address, described by `render.yaml`:

- FastAPI serves the built frontend and the API from the same address. Opening or refreshing any page's address, such as `/deals/3`, works. The browser checks for a new version of the page on every visit. A built file that no longer exists is a `404`.
- Migrations run when it starts (DM-8), and the first start fills the database with the sample data (SD-5).
- `render.yaml` lists the three settings by name without their values, sets `TZ` to `Europe/London` (C8), and uses `GET /api/health` as the health check.
- A push to `main` deploys once CI passes.
- The free plan puts the app to sleep after 15 minutes without visits. The next visit takes about a minute while it wakes.
- Nothing is kept on Render's disk, which is wiped on every restart. All the data is in Supabase.
