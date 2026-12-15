# Plan: sign-in, search and a user menu

This plan builds what `docs/spec.md` and its area files describe for `docs/changes/multi-user/intent.md`. All four phases are built, apart from the steps that need the person's Supabase and Render accounts: phase 1 step 6, the checks on Supabase in section 4, and the merge and deploy in phase 4. Section 5 lists where the build differs from this plan.

How it works, in short:

- The browser signs in and gets a token, which it sends with every request. The backend checks the token, works out who the person is and records them on whatever they add or change.
- The app runs in one of two modes. Local mode uses SQLite and made-up teammates. Otherwise it uses Supabase. Everything after "who is this person, and which database" is the same code in both.

## 1. Files that change

The work is in nine parts. **Each file belongs to one part for the whole change, and only that part edits it.** If a part needs a line in someone else's file, the owner adds it; section 2 says when. Paths in parts 3 to 7 are under `frontend/src/` unless they start with another folder.

| Part | Covers | Phases |
|---|---|---|
| 1. Database and hosting | Settings, Postgres, migrations, sample data, start-up, Render | 1, 2, 4 |
| 2. Sign-in and people, backend | Checking tokens, `people`, who added and changed each record | 1 |
| 3. App frame, frontend | Routes, top bar, sidebar, shared styles, API client, test helpers | 1, 2, 3 |
| 4. Sign-in screen | The screen and the browser's session | 1 |
| 5. Who added it, on screen | Record pages, timeline, recent activity | 1 |
| 6. Search | The search API and the search box | 2 |
| 7. User menu and theme | The menu, and Light, Dark and System | 3 |
| 8. End-to-end tests | `e2e/` | 1, 2, 3 |
| 9. Documents | `docs/` | All |

### What the parts agree on first

These let the parts be built at the same time. Changing one means telling the parts that use it.

- **Who is asking (2, used by 6):** a route gets the signed-in person from a `CurrentPerson` parameter. Services that add or change a record take the person's ID.
- **Records in the API (2, used by 3 and 5):** each organization, contact, deal and activity has `created_at`, `updated_at`, `created_by` and `updated_by`. The last two are the name to show, or `null` if nobody was recorded.
- **`GET /api/config` (2, used by 4):** `{"local": true, "email": …, "password": …}` with the first sample teammate's details, or `{"local": false, "supabase_url": …, "publishable_key": …}`.
- **`GET /api/me` (2, used by 4 and 7):** `{"id", "name", "email", "initials"}`.
- **`GET /api/search?q=` (6):** `{"organizations", "contacts", "deals"}`, each `{"total", "results": [{"id", "name", "detail"}]}`.
- **The session (4, used by 3 and 7):** `useSession()` gives the person, whether the app is in local mode, and `signOut()`.
- **The API client (3, used by 4):** part 4 tells it where to get the token and what to do when the backend answers `401`. This way `shared/` never imports from a feature.
- **The top bar (3, used by 6 and 7):** `TopBar` has two places, `search` and `menu`. `App.tsx` puts `SearchBar` and `UserMenu` in them.

### Part 1: database and hosting

- **`pyproject.toml`, `uv.lock`**: add `psycopg[binary]` and `pyjwt[crypto]`. Part 2 needs PyJWT, but this part adds both.
- **`backend/app/core/config.py`**: the mode and the settings. Local mode only with `ACCOUNTABLE_MODE=local`, and never on Render (Render sets `RENDER`). Otherwise a missing setting stops the app and is named, without its value.
- **`backend/app/core/db.py`**: a Postgres engine as well as SQLite, and everything else that differs between them: the migration lock, adding or updating a person in one statement, and moving the ID counters on after the seed.
- **`backend/app/core/tables.py`**: the `people` table, and `created_by` and `updated_by` on the four record tables.
- **`backend/app/core/migrate.py`**: fills a new database in the same transaction as the migrations, so a failed first start leaves nothing behind.
- **`backend/app/core/clock.py`**: turns a stored UTC time into the app's local time.
- **`backend/migrations/versions/0003_people.py`** (new): `people` and the author columns, and row-level security on every table, `alembic_version` included (Postgres only).
- **`backend/app/main.py`**: builds the app from the settings, adds the routers (every one but the few in BR-15 needs a signed-in person), and has `/docs` in local mode only.
- **`backend/app/web.py`** (new): serves the built frontend. Any page's address gives the app; an unknown `/api` address gives a 404.
- **`backend/app/seed/names.py`, `run.py`, `__main__.py`**: three teammates who added and changed the sample records. The command refuses to run outside local mode.
- **`package.json`** (root): `dev`, `seed` and the new `start`.
- **`scripts/local.mjs`, `scripts/start.mjs`** (new): set local mode, and build and run the app against Supabase. They're scripts because setting a variable inside an npm command doesn't work on Windows.
- **`render.yaml`, `.env.example`** (new): the three settings by name, with no values.
- **Tests**: `backend/tests/conftest.py`, `test_config.py` (new), `test_web.py` (new), `test_db.py`, `test_migrations.py`, `test_seed.py`, `test_health.py`.

### Part 2: sign-in and people, backend

- **`backend/app/accounts/`** (new):
  - `tokens.py`: checks a token, with one checker for Supabase and one for local mode.
  - `local.py`: local sign-in for the sample teammates.
  - `people.py`: saves and reads people; names and initials.
  - `current.py`: `CurrentPerson`, which answers `401` or `503` when there's nobody.
  - `authors.py`: adds the names for `created_by` and `updated_by` to a query.
  - `routes.py`: `/config`, `/me` and `/local-sign-in`.
- **`backend/app/{organizations,contacts,deals,activities}/{routes,service}.py`**: pass the person through, record them, and return the names. Renumbering a column and losing a link keep the old `updated_at` and `updated_by` (BR-17). Today both change `updated_at`.
- **`backend/app/dashboard/figures.py`**: follow-ups go through the same function as the timeline, so they carry the names too.
- **Tests**: `test_tokens.py`, `test_accounts.py`, `test_access.py`, `test_authors.py` (all new, in `backend/tests/`), `test_organizations.py`, `test_contacts.py`, `test_deals.py`, `test_activities.py`, `test_deletes.py`, `test_pipeline_move.py`, `test_dashboard.py`.

### Part 3: app frame, frontend

- **`frontend/package.json`, `package-lock.json`**: add `@supabase/auth-js`.
- **`frontend/vitest.config.ts`**: a one-second limit per test, except in CI (TS-2).
- **`app/App.tsx`, `app/main.tsx`**: the sign-in gate around every page, the top bar, and following the device's theme.
- **`shared/layout/TopBar.tsx`, `TopBar.css`** (new): the bar and its two places.
- **`shared/layout/Sidebar.tsx`**: loses the Dark mode switch. The "Local data" line shows in local mode only.
- **`shared/theme/ThemeToggle.tsx`, `ThemeToggle.test.tsx`**: deleted.
- **`shared/styles/global.css`, `tokens.css`**: room for the top bar, the colours for panels that open over the page (VD-5), and no more switch styles.
- **`shared/api/client.ts`, `types.ts`, `keys.ts`**: send the token, report a `401`, the author fields, and keys for the person and the search.
- **`test/app.tsx`, `test/fixtures.ts`**: tests start signed in, so the existing page tests stay as they are.
- **Tests**: `app/App.test.tsx`, `shared/layout/Sidebar.test.tsx`, `shared/layout/TopBar.test.tsx` (new), `shared/api/client.test.ts`, `shared/styles/tokens.test.ts`.

New parts of the screen keep their styles in a `.css` file next to the component, so nobody else has to edit `global.css`. Colours still come only from `tokens.css`.

### Part 4: sign-in screen

All new, in `features/accounts/`:

- **`SignInGate.tsx`**: shows the sign-in screen in place of the page. The address doesn't change, so signing in shows the page you asked for.
- **`SignInPage.tsx`, `SignInPage.css`, `schema.ts`**: the screen, its styles and its form rules.
- **`session.tsx`**: `useSession()`. Signing out clears everything the app has loaded.
- **`localAuth.ts`, `supabaseAuth.ts`**: the two ways to sign in, behind the same functions. The Supabase one loads only when it's needed.
- **`api.ts`**: `/config`, `/me` and `/local-sign-in`.
- **Tests**: `SignInPage.test.tsx`, `session.test.tsx`, `supabaseAuth.test.ts`.

### Part 5: who added it, on screen

- **`shared/ui/AddedBy.tsx`, `AddedBy.test.tsx`** (new): the "Added by" and "Last changed by" lines.
- **`features/organizations/OrganizationPage.tsx`, `features/contacts/ContactPage.tsx`, `features/deals/DealPage.tsx`**: show them at the end of the details.
- **`features/activities/Timeline.tsx`, `features/dashboard/RecentActivity.tsx`**: "by Maya Torres", and "changed by Sam Okafor" in the timeline.
- **Tests**: `OrganizationPages.test.tsx`, `ContactPages.test.tsx`, `DealPages.test.tsx`, `Timeline.test.tsx`, `DashboardPage.test.tsx`, each next to its page.

### Part 6: search

All new:

- **`backend/app/search/{__init__,routes,service}.py`**, **`backend/tests/test_search.py`**. The names are read from the database and matched in Python, not in SQL. SQLite can't ignore the case of letters like É, and the two databases sort differently, so this is the simplest way to get the same results on both (BR-19). With a few hundred records it's quick.
- **`features/search/SearchBar.tsx`, `SearchBar.css`, `api.ts`, `SearchBar.test.tsx`**

### Part 7: user menu and theme

- **`features/accounts/UserMenu.tsx`, `UserMenu.css`, `UserMenu.test.tsx`** (new). The rest of that folder is part 4's.
- **`shared/theme/theme.ts`, `theme.test.ts`**: adds System, which follows the device. It keeps the same saved key, so an earlier choice of dark still counts.
- **`frontend/index.html`**: the script that runs before the first paint handles System too.

### Part 8: end-to-end tests

- **`e2e/playwright.config.ts`, `helpers.ts`**: local mode, and signing in.
- **`e2e/sign-in.spec.ts`, `authors.spec.ts`, `search.spec.ts`, `user-menu.spec.ts`** (new).
- **`e2e/theme.spec.ts`**: uses the menu in place of the switch.
- **`e2e/startup.spec.ts`, `persistence.spec.ts`, `pipeline.spec.ts`**: they open the app or call the API directly, so they need to sign in. The other specs get it from `helpers.ts`.

### Part 9: documents

- **`docs/STATUS.md`**: progress, "Running it", and the steps for Supabase and Render.
- **`docs/specs/accounts.md`**: two points this plan settles. In local mode, `/api/config` also gives the details to fill in (API-11). `created_at` and `updated_at` are sent in the app's local time (API-14), because they're stored in UTC and would show an hour early in summer.
- **`docs/TECH_STACK.md`** and **`.claude/agents/ui-check.md`**: already updated; correct them if the build differs.
- **`docs/changes/multi-user/plan.md`**: this file, when the build departs from it.

### New dependencies

The intent allows a new dependency only if this plan makes the case for it. All four are approved.

| Package | Why it's needed | Instead of | Cost |
|---|---|---|---|
| `alembic` (installed) | The app could create tables but not change them. Made by the SQLAlchemy project, and works on both databases | Our own numbered scripts, and tracking which have run | MIT. Brings Mako and MarkupSafe |
| `psycopg[binary]` | Python has no Postgres driver. This is the current standard one, and `[binary]` needs no compiler | `asyncpg`, which means rewriting every query as async, or the older `psycopg2` | LGPL-3.0, fine to use as a library. About 4 MB |
| `pyjwt[crypto]` | Checks each token's signature, and fetches and remembers Supabase's public keys | Asking Supabase about every request, or our own signature check, which isn't safe | MIT. Brings `cryptography`, `cffi` and `pycparser` |
| `@supabase/auth-js` | Signs in, and renews the token safely with several tabs open. It's the sign-in part of Supabase's library: 25 KB compressed, against 61 KB for all of it | The full `@supabase/supabase-js`, which can also read the database from the browser, or our own calls | MIT. Brings `tslib` |

## 2. Order of work

Each phase ends with `npm run check` passing and `docs/STATUS.md` updated. Within a phase, parts on the same step can be built at the same time.

### Phase 1: sign-in and the database

1. **Migrations and `value_pence`: done.** The app runs its migrations when it starts. Two rules for later ones:
   - Don't use Alembic's `batch_alter_table` on a table others link to. On SQLite it drops and rebuilds the table, which unlinks the records pointing to it.
   - Don't edit a migration once it's on `main`. Add another.
2. **Foundations.** Part 1: settings, Postgres, migration `0003`, teammates and authors in the sample data. Part 3: the dependency, the API client, types and test helpers.
3. **Sign-in and authors.** Parts 2, 4 and 5.
4. **Join up.** Part 1 turns on the routers and the sign-in rule in `main.py`, and adds `web.py` and `npm start`. Part 3 puts the gate in `App.tsx`. Between this step and the next, the end-to-end tests fail, because they don't sign in yet.
5. **End-to-end tests.** Part 8: signing in for every existing spec, then `sign-in.spec.ts` and `authors.spec.ts`.
6. **First run against Supabase.** With the person, because it needs their project:
   - They check that the project signs tokens with ES256 or RS256, switch off new sign-ups, add two people and fill in `.env`, using the **Session pooler** address for `DATABASE_URL`.
   - Test the migrations on a throwaway local Postgres first.
   - Then `npm start`, and the by-hand Postgres checks in section 4.

There's no way to sign out on screen until phase 3, because the button is in the user menu. Signing out itself is built and tested here.

### Phase 2: search

1. Part 6 builds the API and the search box. Part 3 builds the top bar and its colours.
2. **Join up.** Part 1 adds the search router to `main.py`. Part 3 puts `SearchBar` in the top bar.
3. Part 8 adds `search.spec.ts`.

### Phase 3: the user menu

1. Part 7 builds the menu and the System theme.
2. **Join up.** Part 3 puts `UserMenu` in the top bar, starts following the device's theme, and removes the sidebar switch and its styles.
3. Part 8 adds `user-menu.spec.ts` and changes `theme.spec.ts`.
4. Run ui-check on every page, in light and dark mode.

### Phase 4: finish and deploy

1. Part 1 adds `render.yaml`. Part 9 finishes the documents.
2. The by-hand checks in section 4, then the review against `docs/REVIEW.md` and its fixes.
3. `docs/IMPROVE.md`, then merge. Render deploys once CI passes on `main`. Check the live app (CRIT-15).

## 3. Risks

**Data and access**

- **The team's data could be open to anyone with the public key.** *Handled by* migration `0003`, which switches on row-level security in the same transaction that creates the tables. A check by hand confirms the key alone reads nothing.
- **A new route could forget to ask for sign-in.** *Handled by* adding the rule where routers are added, and a test that goes through the app's own list of routes.
- **Tests or the reset could touch the team's data.** *Handled by* local mode never reading the Supabase settings, and the seed command refusing to run outside it.
- **The local sign-in could work on the team's app.** *Handled by* its route not existing there, the Supabase checker accepting only Supabase's keys, and the app refusing local mode on Render.
- **`npm start` works on the team's real data.** There's one Supabase project, so there's no safe copy to practise on. *Handled by* testing migrations on a local Postgres first. A second free project for testing would be safer.

**Supabase**

- **The project may still use the older shared secret.** PyJWT would have no public key to check with. *Handled by* checking before phase 1, step 3.
- **Signing out could sign you out everywhere.** That's the library's default. *Handled by* asking for this browser only, with a test.
- **Supabase can be down or slow.** *Handled by* remembering its keys, a short time limit, and answering `503` without signing anyone out.
- **The free plan allows few connections, and pauses projects that aren't used.** *Handled by* a small connection pool that replaces dropped connections. A paused project has to be woken in the dashboard.

**The two databases**

- **The tests only use SQLite.** *Handled by* keeping the differences in `db.py`, and the Postgres checks by hand. Found already by trying it:
  - After the seed, Postgres refuses the first new record, because its ID counter is still at 1. The seed must move it on.
  - Alembic can't add a linked column on SQLite unless `inline_references=True` is set.
- **Two first requests at once.** The dashboard could try to add the same person twice. *Handled by* adding or updating in one statement.
- **Wrong author or time after a side effect.** `updated_at` changes by itself on every update today, including renumbering. *Handled by* keeping the old values there, with tests.

**Screens**

- **A slow search could show the wrong results.** *Handled by* tying results to the text they were asked for, with a test that answers out of order.
- **The menu and the search list are written by hand,** with no library, and keyboard and screen reader behaviour is easy to get wrong. *Handled by* following the standard menu and combobox patterns, tests with the keyboard and by role, and ui-check.
- **One person could see what the last one loaded.** *Handled by* clearing it on sign-out, with a test.
- **A light flash with System chosen.** *Handled by* the script in `index.html`, tested against `theme.ts`.

**Building and deploying**

- **Parts waiting on each other.** *Handled by* the agreements in section 1 and the "Join up" steps.
- **The e2e tests could hide a missing token.** If Playwright added the token to every request, a page that forgot it would still pass. *Handled by* adding it only to the tests' own API calls.
- **Render is only tried at the end.** The build needs Python, uv and Node together. Render supports all three, but this hasn't been tried. If it fails, the fallback is a Dockerfile.

## 4. Proof

Every unit test takes under a second, and nothing here touches Supabase or the internet, apart from the checks by hand. All new tests are written before the code they cover.

### Backend unit tests (pytest)

| File | What it proves |
|---|---|
| `test_config.py` | Local mode has to be asked for, ignores the Supabase settings and is refused on Render. A missing setting is named and no value is printed |
| `test_migrations.py` | Migration `0003` on a new database and an old one: records are kept, with no author. Both match `tables.py`. If the seed fails, the database is still new. The existing tests still pass |
| `test_db.py` | The same person added twice at once makes one row. A new record after the seed gets the next ID |
| `test_seed.py` | Three teammates; every record has an author; the dashboard figures don't change. `npm run seed` refuses outside local mode |
| `test_web.py` | `/deals/3` gives the app; a built file is served; an unknown `/api` address gives a 404; no file outside the build is served; `/docs` exists in local mode only |
| `test_tokens.py` | A good token passes. Refused: missing, forged, expired, anonymous, another project's, unsigned, the wrong kind of signature, and a local token outside local mode. Supabase out of reach gives `503`. A changed key is fetched again |
| `test_access.py` | Every route in the app refuses a request with no token, apart from the ones in BR-15, which return no business data |
| `test_accounts.py` | `/config` in both modes never gives `DATABASE_URL`. `/me`. Local sign-in, a wrong password, and a 404 outside local mode. Names and initials. A changed name is saved. Someone named in the request is ignored |
| `test_authors.py` | Each action in BR-17 records the right person, for all four records. A stage change belongs to whoever made it. Renumbering and a lost link change nothing. Old records give `null`. Times are local, in summer and winter |
| `test_search.py` | Part of a name, any case ("élan" finds "Élan"), spaces trimmed, `%` and `_` as ordinary characters. Names that start with the text come first. At most 5, with the total. The detail for each kind, and "No organization". Blank text. Emails and notes aren't searched |
| The existing files | The rules they cover still hold when signed in |

### Frontend unit tests (Vitest)

| File | What it proves |
|---|---|
| `client.test.ts` | The token is sent. A `401` reports being signed out; a `503` doesn't |
| `SignInPage.test.tsx` | Each message in UI-19, the email kept after a refusal, Enter, and details filled in only in local mode. No data or sidebar shows around it |
| `session.test.tsx` | Staying signed in after a reload. The page you asked for after signing in. Several refusals at once give one message. Signing out clears what was loaded |
| `supabaseAuth.test.ts` | Signing out is for this browser only. A wrong password and Supabase out of reach give different messages |
| `AddedBy.test.tsx`, `Timeline.test.tsx`, `DashboardPage.test.tsx`, the three `*Pages.test.tsx` | The names and dates in UI-22 and UI-23. "changed by" shows only for someone else. "Not recorded" |
| `TopBar.test.tsx`, `App.test.tsx`, `Sidebar.test.tsx` | The bar is on every page. The "Local data" line shows in local mode only. There's no Dark mode switch |
| `SearchBar.test.tsx` | Groups and "5 of 12". Arrow keys across groups, Enter, click, Escape, click outside. The no-match and failed messages. An early search that answers late is ignored |
| `UserMenu.test.tsx` | Name and email, or the email alone. The keyboard, and focus going back to the button. The ticked theme. Sign out |
| `theme.test.ts` | Light, Dark and System are saved and applied. System follows a change on the device. `index.html` agrees with `theme.ts`. An earlier choice of dark still counts |
| `tokens.test.ts` | The new text and background pairs are at least 4.5:1 in both modes |

### End-to-end tests (Playwright)

| File | What it proves |
|---|---|
| `sign-in.spec.ts` | Every page shows the sign-in screen when signed out. A wrong password is refused. One click signs in with the details filled in, and lands on the page asked for. Still signed in after a reload. A token that stops working shows "You've been signed out" |
| `authors.spec.ts` | One teammate adds a deal, and a second edits it, moves it and logs a call. Both names show on its page, its timeline and the dashboard |
| `search.spec.ts` | An organization, a contact and a deal are each found by part of a name in mixed case, and opened with the keyboard. No match |
| `user-menu.spec.ts` | Opened and used with the keyboard. Signing out, then signing in as someone else, shows none of the first person's details |
| `theme.spec.ts` | Dark from the menu, still dark after a reload and on the sign-in screen, with no light flash. System follows the device while the app is open. Back to Light |
| `startup.spec.ts` | Starts signed out, signs in and opens every section. At 1024px the top bar fits with no sideways scroll |
| The existing specs | Everything works as before when signed in, with no console errors |

### By hand

- **`npm run check` twice,** with and without `.env` (CRIT-13).
- **On Supabase, with `npm start`** (TS-4, CRIT-14): sign in; add, edit, move and delete records, including a deal worth £1,000,000,000; search in mixed case; restart and find everything still there.
- **The publishable key alone reads no table,** by asking Supabase's data API for each one.
- **Every screen in Chrome,** by eye, in both modes with the console open, and ui-check (CRIT-7, CRIT-8).
- **On Render after the merge** (CRIT-15): two people sign in and see each other's changes after a refresh. Opening `/deals/3` directly works. "Today" is the UK date.

### Every new or changed requirement

| Requirements | Phase | Proved by |
|---|---|---|
| DM-5, DM-8 | 1 | `test_migrations.py`; on Postgres by hand |
| C13, C18, CMD-1, CMD-5 | 1 | `test_config.py`, `test_seed.py` |
| DM-1, DM-2, CMD-4 | 1 | `npm start` by hand; the existing delete tests |
| DM-9 | 1 | The publishable key check, by hand |
| C9, SD-3, SD-4, SD-5 | 1 | `test_seed.py`, `test_migrations.py`, `test_db.py` |
| C19, BR-15, BR-16, API-9, API-11, API-12, API-13 | 1 | `test_tokens.py`, `test_access.py`, `test_accounts.py` |
| C14, DM-6, BR-18 | 1 | `test_accounts.py` |
| C15, DM-7, BR-4, BR-5, BR-17, API-14 | 1 | `test_authors.py`, `test_migrations.py` |
| C16, BR-8 | 1 | `PipelinePage.test.tsx` (existing), `authors.spec.ts` |
| C20, C21 | 1 | The steps in `docs/STATUS.md`, tried by hand on a test person |
| UI-19, UI-20 | 1 | `SignInPage.test.tsx`, `session.test.tsx`, `sign-in.spec.ts` |
| UI-6, UI-7, UI-22, UI-23 | 1 | `AddedBy.test.tsx`, `Timeline.test.tsx`, `DashboardPage.test.tsx`, `authors.spec.ts` |
| TS-2, TS-3 | 1 | The time limits in `conftest.py` and `vitest.config.ts`; `npm run check` with no `.env` |
| C17, BR-19, BR-20, API-15, UI-26, UI-27, UI-28 | 2 | `test_search.py`, `SearchBar.test.tsx`, `search.spec.ts` |
| UI-24 | 2 | `TopBar.test.tsx`, `startup.spec.ts` |
| VD-4, VD-5 | 2, 3 | `tokens.test.ts`, the colour check, ui-check |
| C11, UI-17, UI-25 | 3 | `theme.test.ts`, `theme.spec.ts`, `Sidebar.test.tsx` |
| UI-21, UI-29 | 3 | `UserMenu.test.tsx`, `user-menu.spec.ts`, `Sidebar.test.tsx` |
| C8, CMD-3, CMD-6 | 4 | `test_authors.py`, the live app by hand |
| TS-1, TS-4, CRIT-1 to CRIT-15 | 4 | All of the above |

## 5. Different from the plan

The spec files have each of these too, where it changes what the app does.

- **A change is saved before the reply is sent.** FastAPI ends a request's database connection after replying unless told otherwise, so a page could reload the old data, or be told a failed save had worked. `Conn` asks for it to end first.
- **The app is built by a function,** `create_app()`, so that each test can have its own settings. Uvicorn is started with `--factory`.
- **The database connection is encrypted by default** (`sslmode=require`), because psycopg would otherwise fall back to a plain one.
- **A new database is one with none of our tables.** Supabase's own tables don't count.
- **The sample teammates** are Maya Torres, Daniel Osei and Rebecca Lindqvist. Sam Okafor, used in the spec's examples, is already a sample contact.
- **`features/accounts/auth.ts`** is an extra file: what the local and Supabase sign-ins have in common.
- **No query key for the person.** The session keeps them, so there's nothing to look up by key.
- **A "Try again" screen** for when the app can't tell whether you're signed in. The plan didn't say what to show.
- **The missing sign-out message.** With the real library, "You've been signed out" vanished at once, because the library reports the same ending again a moment later. Found by running the built app in a browser against a stand-in for Supabase; now a test in `session.test.tsx`.
- **`startup.spec.ts` waits for the sign-in** before checking each page at 1024px. Without that it measured the sign-in screen every time, and passed.
- **`test_pipeline_move.py`**: the 60-drop test no longer reloads the whole deal list on each drop. With coverage on, it took longer than the new one-second limit.
- **`render.yaml`** also sets the Python and Node versions and the region (Frankfurt), and skips npm's install scripts, whose only job here is the git hooks.
- **The deal form's label** said "Value ($)". Fixed here, as it was left over from this branch's change to pounds.
- **The ui-check hook** made the agent save screenshots in the repo root, because the Playwright server now resolves names from there. Names must now start with `.playwright-mcp/`.
- **Fixed after the review:** a card move that failed after signing out could put the last person's deals back in the browser; Escape did nothing in the user menu after clicking your name; and a new sign-in that the backend refused gave a vague message. While testing these, the fake API in `test/app.tsx` turned out not to wait for late replies, so the two "answers late" tests proved nothing. They now fail without the code they cover.
