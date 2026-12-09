This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

Libraries chosen for the MVP (see `docs/spec.md`):

- Frontend:
  - React Router for pages
  - TanStack Query for loading and saving data
  - TanStack Table for the data tables
  - dnd-kit for the drag-and-drop pipeline
  - Recharts for the charts
  - React Hook Form with Zod for forms and their validation
  - Lucide for icons
  - `@fontsource` packages for the brand fonts (Instrument Sans, Instrument Serif, JetBrains Mono), bundled with the app so it needs no internet
- Backend:
  - FastAPI with Uvicorn
  - SQLAlchemy Core for the database
  - Pydantic for checking requests
- Root: `concurrently` to run the backend and frontend together

In development the backend runs on port 8000 and Vite on port 5173. Vite forwards `/api` to the backend, so the app is opened at `http://localhost:5173`. The database file is `backend/data/accountable.db`, and the `ACCOUNTABLE_DB` environment variable points it somewhere else, which is how the tests use a database of their own.

Searching and sorting the tables happen in the browser, since there's no paging and only a few hundred rows at most.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.
