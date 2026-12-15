This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API, and never from the database. The backend uses SQLAlchemy Core with no raw SQL, apart from a few database settings in `backend/app/core/db.py` and the migrations. It fills a new database with the sample data.

The app runs in one of two ways (C13 in `docs/specs/platform.md`):

| | Local mode | The team's app |
|---|---|---|
| Started with | `npm run dev`, and by the tests | Render, or `npm start` on a computer |
| Database | A SQLite file | Postgres on Supabase |
| Sign-in | Made-up teammates | Supabase Auth, with an email and password |
| Needs | Nothing else, not even the internet | The internet and the settings in `.env` |

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

Libraries:

- Frontend:
  - React Router for pages
  - TanStack Query for loading and saving data
  - TanStack Table for the data tables
  - dnd-kit for the drag-and-drop pipeline
  - Recharts for the charts
  - React Hook Form with Zod for forms and their validation
  - Lucide for icons
  - `@supabase/auth-js` for signing in: the sign-in part of Supabase's library, without the parts that read the database
  - `@fontsource` packages for the brand fonts (Instrument Sans, Instrument Serif, JetBrains Mono), bundled with the app so it needs no internet
- Backend:
  - FastAPI with Uvicorn
  - SQLAlchemy Core for the database
  - Alembic for migrations, in `backend/migrations/`. They run when the app starts
  - psycopg 3 (`psycopg[binary]`) to connect to Postgres
  - PyJWT (`pyjwt[crypto]`) to check sign-in tokens
  - Pydantic for checking requests
- Root: `concurrently` to run the backend and frontend together

In development the backend runs on port 8000 and Vite on port 5173. Vite forwards `/api` to the backend, so the app is opened at `http://localhost:5173`. The database file is `backend/data/accountable.db`, and the `ACCOUNTABLE_DB` environment variable points it somewhere else, which is how the tests use a database of their own.

Searching and sorting the tables happen in the browser, since there's no paging and only a few hundred rows at most. The search box in the top bar asks the backend.

The team's app runs on Render's free plan as one web service, described by `render.yaml`: FastAPI serves the built frontend and the API from the same address. The settings are `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Only the last two ever reach the browser. The details are in `docs/specs/platform.md`.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together, in local mode
- `npm start` builds the frontend and runs the app the way Render does, on port 8080, against Supabase. It works on the team's real data
- `npm test` runs all the tests and fails if any test fails or unit test coverage is below 80%
- `npm run check` runs every check (formatting, linting, type checks, complexity, secrets, then `npm test`) and fails if any fails; `npm run check:quick` leaves out the end-to-end tests
- `npm run format` fixes the formatting
- `npm run seed` resets the local database to the sample data. It never touches Supabase

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests run in local mode with a database of their own, so running them never changes your data and never touches Supabase.

Checks, all run by `npm run check`:

- Frontend: Prettier (`.prettierrc.json`), ESLint 9 (`eslint.config.mjs`: the recommended JavaScript, typescript-eslint, React Hooks and jsx-a11y rules, and `complexity` at most 15) and `tsc`
- Backend: `ruff format`, `ruff check` (its default rules plus `C901` at most 15) and `ty`, set up in `pyproject.toml` and installed by uv as dev dependencies
- Colours: `scripts/check-colours.mjs` fails if a hex colour, `rgb()`, `rgba()`, `hsl()` or `hsla()` appears in `frontend/src` outside `shared/styles/tokens.css` (test files and `src/test/` left out), so dark mode never needs an override scattered through the code. Plain Node, no dependency
- Secrets: gitleaks (`.gitleaks.toml`) over the files and the git history, allowing the git-ignored `.env` and `test-results/` (recordings of failed end-to-end tests, which hold local mode's made-up tokens). It is a separate program: install it with `brew install gitleaks` (or from its GitHub releases)
- Coverage: pytest-cov and Vitest's v8 coverage, each failing under 80%

Hooks:

- Git: lefthook (`lefthook.yml`, installed by `npm install`). The pre-commit hook formats the staged files (Prettier, `ruff format`) and adds the fixes to the commit, then runs ESLint, `tsc`, `ruff check`, `ty` and gitleaks on the staged changes. It skips the tests to stay quick (about 2 seconds).
- Coding agent (Claude Code, `.claude/settings.json`, scripts in `.claude/hooks/`): when the agent finishes a turn, `npm run check:quick` runs and any failure goes back to the agent to fix, once per turn. Any change to `.env` or `.env.*` (but not `.env.example`) is refused, through the file tools or a shell command. The two subagents in `.claude/agents/` each have a hook of their own: `reviewer` can run only shell commands that read, and `ui-check` can save screenshots only in `.playwright-mcp/`.

CI: GitHub Actions (`.github/workflows/ci.yml`), one job named `check` on every push to any branch. It installs gitleaks (pinned version, checksum verified) and scans the files and history first, so a leaked secret fails the run straight away. Then it sets up Node 24 and uv (`astral-sh/setup-uv` pinned to its full release number, since it has no major version tags; it installs the latest uv) and runs `npm run check:quick`: every check except the end-to-end tests, which run locally with `npm run check`. It uses no secrets.

typescript-eslint doesn't support TypeScript 7 yet, so the root `package.json` installs TypeScript 6 for ESLint to parse with, while `frontend/` keeps TypeScript 7 for `tsc`. Once typescript-eslint supports 7, drop the root `typescript` dependency.
