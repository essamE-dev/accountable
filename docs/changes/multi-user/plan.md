# Plan: sign-in, search and a user menu

This plan builds what `docs/spec.md` and its area files describe for `docs/changes/multi-user/intent.md`.

So far it covers the new dependencies and the first phase, migrations, which is done. The phases for Supabase, sign-in, who added what, search, the user menu and Render still have to be written.

## 1. New dependencies

The intent allows a new dependency only if this plan makes the case for it. There are four. Each is added in the phase that first uses it, so only Alembic is installed so far.

| Package | For | Where | Licence | Status |
|---|---|---|---|---|
| `alembic` | Migrations | Backend | MIT | Installed in phase 1 |
| `psycopg[binary]` | Connecting to Postgres | Backend | LGPL-3.0 | Approved, not installed yet |
| `pyjwt[crypto]` | Checking sign-in tokens | Backend | MIT | Approved, not installed yet |
| `@supabase/auth-js` | Signing in | Frontend | MIT | Approved, not installed yet |

### Alembic: migrations (DM-8)

- **Why it's needed:** the app could only create missing tables. It couldn't change one that exists, so renaming a column would have broken every existing database.
- **Why this one:** it's made by the SQLAlchemy project for SQLAlchemy, and works on both SQLite and Postgres. It can also compare a database with `tables.py`, and a test uses that to catch a table change made without a migration.
- **Instead of:** our own numbered scripts. That means writing the version tracking and the differences between the two databases ourselves.
- **Cost:** it brings in Mako and MarkupSafe.

### psycopg: Postgres (DM-1)

- **Why it's needed:** SQLAlchemy needs a driver for each database. Python includes one for SQLite and none for Postgres.
- **Why this one:** it's the current version of the standard Python driver, and SQLAlchemy supports it directly. It works with ordinary (not async) code, which is how the backend is written. `[binary]` means nobody has to install Postgres tools or a compiler, on Render or on Mac, Linux or Windows.
- **Instead of:** `asyncpg`, which would mean rewriting every query as async, or `psycopg2`, the older version.
- **Cost:** about 4 MB. The LGPL licence lets us use it as a library without any effect on our own code's licence.
- **Tried:** phase 1's migrations ran through it on a temporary local Postgres, and made exactly the tables in `tables.py`.

### PyJWT: checking tokens (BR-15)

- **Why it's needed:** the backend must check on every request that the token was signed by our Supabase project and hasn't run out.
- **Why this one:** it's small and widely used. It fetches and remembers the project's public keys, and fetches them again when Supabase changes them. `[crypto]` adds the `cryptography` package, which the signature check needs.
- **Instead of:** asking Supabase about the token on every request, which adds a trip over the internet to each one. Writing our own signature check isn't safe.
- **Cost:** it brings in `cryptography`, `cffi` and `pycparser`.
- **Needs:** the Supabase project must sign tokens with its newer public and private keys, not the older shared secret. Check this in the dashboard before starting that phase.

### auth-js: signing in (UI-19, UI-20)

- **Why it's needed:** the browser has to sign in, keep the session after a refresh, renew the token before it runs out, and cope with several tabs open at once.
- **Why this one:** it's the sign-in part of Supabase's own library, published separately. Built and compressed, it's 25 KB; the full `@supabase/supabase-js` is 61 KB. The rest of the full library talks to the database from the browser, which Accountable must never do.
- **Instead of:** our own calls to Supabase's sign-in address. Signing in is one request, but renewing tokens across tabs is easy to get wrong, and it signs people out at random when it is.
- **Cost:** it brings in `tslib`. Supabase's guides mostly show the full library, so its address and key are set by hand.

## 2. Phases

### Phase 1: migrations, and the value in pence (DM-5, DM-8, SD-5). Done

- **`backend/migrations/`**: `0001` creates the four tables as they were before migrations, with the deal value as a big integer. `0002` renames `value_cents` to `value_pence` without changing any amounts.
- **`backend/app/core/migrate.py`**: runs the migrations when the app starts and before `npm run seed`. A database from before migrations is marked as being at `0001`, so only the rename runs on it.
- **`backend/app/core/db.py`**: all the migrations run in one transaction that holds SQLite's write lock. A failed one changes nothing, and a second copy of the app waits its turn.
- **`backend/app/main.py`**: a database is new if it has no tables. Before, it was new if the file didn't exist.

Two rules for later migrations:

- **Don't use Alembic's `batch_alter_table` on a table others link to.** On SQLite it drops and rebuilds the table, and with foreign keys on that unlinks the records pointing to it. Tried on `deals`: every activity lost its deal.
- **Don't edit a migration once it's on `main`.** Add another.

Proof: `backend/tests/test_migrations.py` covers a new database, an old one keeping its records and links, running twice, a failed migration, an empty file, and deleted sample data staying deleted.

### Still to do for migrations, in the Supabase phase

- Switch on row-level security for every table, `alembic_version` included, before the first start against Supabase (DM-9). Migrations `0001` and `0002` don't do it.
- Make a second copy of the app wait on Postgres too. The lock in `db.py` is SQLite's.
- Use Supabase's **Session pooler** connection string for `DATABASE_URL`. The direct one needs IPv6 on the free plan, and the Transaction pooler doesn't suit an app that stays running.
