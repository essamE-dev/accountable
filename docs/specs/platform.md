# Spec: sample data, project layout and commands

How Accountable is laid out, run and reset, and the sample data it starts with. Part of the spec; the summary and index are in `docs/spec.md`. The stack is in `docs/TECH_STACK.md`.

## Decisions

- **[C9] Sample data doesn't go stale.** The seed builds every date relative to the day it runs, so after `npm run seed` the data always covers the last 12 months up to today.

## Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts. [SD-2] Made by `backend/app/seed/`. All dates are relative to the day it runs. It's random but with a fixed seed, so it's the same every time on the same day, which the tests depend on. No activity is dated later than the moment it runs.

- [SD-1] 15 organizations across at least six industries (software, manufacturing, healthcare, retail, logistics, professional services), with realistic made-up names and websites.
- [SD-1] 40 contacts: about 15 leads, 10 qualified, 15 customers, each at one of the organizations.
- [SD-1] 43 deals: 18 open (3 to 5 at each open stage, at least 3 of them late) and 25 closed (about 17 Won and 8 Lost), with close dates spread over the past 12 months so every month has at least one. That gives the won and lost chart and the revenue chart real shape. Values from $2,000 to $120,000.
- [SD-1] 80 activities over the past 12 months, a mix of notes, calls and emails, some on a contact only, some on a deal only, some on both. About 8 with follow-ups due in the next two weeks and 4 overdue.
- [SD-1] Stage-change entries for every deal that has moved past New, in a believable order, so the funnel and timelines look real.

[SD-3] The seed runs on its own when the database file doesn't exist, and `npm run seed` empties the tables and fills them again with the sample data, without deleting the file, so it works while the app is running.

## API

| Method and path | What it does |
|---|---|
| `GET /api/health` | [API-9] Used by the dev script and the tests to wait for the backend |

## Project layout and commands

```
package.json            npm workspaces (frontend), root scripts
pyproject.toml, uv.lock Python project for the backend
backend/app/            FastAPI app, grouped by feature
  main.py               app, routers, health, seed on first start
  core/                 config, database engine, tables, clock, errors
  organizations/        routes, schemas, service (one folder per feature,
  contacts/, deals/,     each with its own routes, schemas and queries;
  activities/            deals/ also has rules.py and positions.py)
  dashboard/            route and figures
  seed/                 sample data
backend/tests/          pytest
frontend/src/           React app, grouped by feature
  app/                  start-up, routes, providers
  shared/               API client, layout, UI parts, DataTable, lib/ (money, dates, stages), styles (colour tokens for both modes), theme (the mode toggle)
  features/             organizations, contacts, deals, activities, pipeline, dashboard:
                        each with its pages, form, Zod schema, and API types and hooks
e2e/                    Playwright tests
docs/                   spec, tech stack, status, review policy, mockups
docs/specs/             the spec's area files (docs/spec.md is the summary and index)
docs/changes/<branch>/  one folder per change: its intent.md and plan.md
```

`shared/` holds only what two or more features use, and never imports from a feature. The only SQLite-specific code is in `backend/app/core/db.py`, so moving to Postgres later touches one file.

Frontend libraries: React Router (pages), TanStack Query (loading and saving data), TanStack Table (tables), dnd-kit (pipeline), Recharts (charts), React Hook Form with Zod (forms), Lucide (icons), `@fontsource` packages (fonts). Backend: FastAPI, SQLAlchemy Core, Pydantic, Uvicorn.

[CMD-2] Commands, the same on Mac, Linux and Windows:

- [CMD-1] `npm run dev` runs `uv run` for the backend on port 8000 and Vite on port 5173 together (with `concurrently`). Vite forwards `/api` to the backend. Open `http://localhost:5173`.
- [CMD-1] `npm test` runs pytest, then Vitest, then Playwright, and fails if any fail or if unit test coverage of the backend or the frontend is below 80%. It uses its own ports (8001, 5174) and database, so it can run beside `npm run dev`.
- [CMD-1] `npm run check` runs every check and fails if any fails: Prettier, ESLint (recommended TypeScript, React Hooks and accessibility rules) and `tsc` for the frontend; a check that no colour value appears in `frontend/src` outside `tokens.css` (`scripts/check-colours.mjs`, see VD-4); `ruff format`, `ruff check` and `ty` for the backend; a cyclomatic complexity of at most 15 per function (ESLint `complexity`, ruff `C901`); gitleaks across the files and git history, allowing the git-ignored `.env`; then `npm test`. `npm run check:quick` runs the same without the end-to-end tests.
- [CMD-1] `npm run format` fixes the formatting (Prettier for the frontend, `ruff format` for the backend).
- [CMD-1] `npm run seed` resets the database to the sample data.

[CMD-3] `docs/STATUS.md` has the setup steps (install Node and uv, `npm install`, `npm run dev`).
