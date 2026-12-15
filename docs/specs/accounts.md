# Spec: sign-in and people

Signing in and out, the people who use Accountable, the menu under your initials, and who added and last changed each record. Part of the spec; the summary and index are in `docs/spec.md`. The top bar and the theme are in `design.md`. Local mode, the settings and Render are in `platform.md`.

## Decisions

- **[C14] Accountable keeps its own list of people.** A token only describes the person it belongs to, so the app couldn't show a teammate's name from it. The backend saves each person's name and email in a `people` table when they use the app, and records point to that table. Someone removed from Supabase stays in `people`, so their name still shows on what they added.
- **[C15] Records from before sign-in.** A local database made before this change is upgraded in place and keeps its records. Nobody knows who added them, so they show "Not recorded".
- **[C19] Removing someone.** People are added and removed in Supabase's dashboard. Someone who is removed can't sign in again, but a token they already hold works until it runs out: an hour with Supabase's default setting.
- **[C20] Forgotten passwords.** Whoever manages Accountable sets a new password for the person in Supabase's SQL editor and passes it on privately. The person keeps the same ID, so their records stay theirs; removing and adding them again would give them a new one. There's no "Forgot password" link yet, because Supabase's built-in email only reaches members of its own organization, so a link needs a separate email service. There's also no screen for changing your own password, so the manager knows the one they set.
- **[C21] Display names are set with SQL.** Supabase's "Add user" form asks only for an email and password, so the manager sets `display_name` in the SQL editor afterwards. It shows in Accountable once the person signs in again, or when their token next renews. The steps for both are in `docs/STATUS.md`.

## Data model

### people

[DM-6] Everyone who has signed in, plus the sample teammates (SD-4 in `platform.md`).

| Column | Type | Rules |
|---|---|---|
| id | text, primary key | the person's Supabase user ID |
| name | text, nullable | the `display_name` in their Supabase user metadata, trimmed. Empty if there isn't one |
| email | text | required. Not unique, because someone removed and added again gets a new ID |
| created_at, updated_at | datetime | UTC |

A person's row is added on their first request after signing in, and updated when the name or email in their token changes.

### Who added and changed a record

[DM-7] Organizations, contacts, deals and activities each have these columns, next to `created_at` and `updated_at`:

| Column | Type | Rules |
|---|---|---|
| created_by | text, nullable, FK to people | who added it. Never changes |
| updated_by | text, nullable, FK to people | who last changed it. The same as `created_by` when the record is new |

Both are always filled in for new records. They are empty only on records from before sign-in (C15).

## Business rules

### Access

- [BR-15] Every route under `/api` refuses a request without a valid token, with `401`. The only exceptions are the ones needed before signing in: `GET /api/health`, `GET /api/config` and, in local mode only, `POST /api/local-sign-in`. None of them returns any business data.
- [BR-15] A token is valid if it was issued by this Supabase project for a signed-in person and hasn't run out. Anonymous tokens are refused. If the backend can't reach Supabase when it needs to check a token, it answers `503`, and never lets the request through.
- [BR-16] The backend takes the person from the token. A person named anywhere else in the request is ignored.
- [BR-15] Everyone who can sign in can see, change and delete everything. New sign-ups must be switched off in Supabase, because the publishable key is public and would otherwise let anyone make an account.

### What counts as a change

[BR-17] Adding a record sets `created_by` and `updated_by`. Editing it, moving its card on the board and ticking a follow-up done or not done set `updated_by` and `updated_at`. A stage-change entry is added by whoever changed the stage. These don't count as a change to a record: renumbering the cards in its column, and losing a link because another record was deleted.

### Names and initials

[BR-18] A person is shown by their name, or by their email if they have no name. Initials are the first letters of the first and last words of the name, in capitals ("Maya Torres" is MT), or one letter if the name is one word. Without a name, it's the first letter of the email. The name is only for showing who someone is, never for deciding what they can do, because people can change their own metadata in Supabase.

## API

Requests carry the token in the `Authorization: Bearer` header.

| Method and path | What it does |
|---|---|
| `GET /api/config` | [API-11] What the sign-in screen needs: whether the app is in local mode, then the Supabase URL and publishable key or, in local mode, the first sample teammate's email and password to fill in. Never returns `DATABASE_URL`. No token needed |
| `GET /api/me` | [API-12] The signed-in person: ID, name, email and initials |
| `POST /api/local-sign-in` | [API-13] Local mode only: checks a sample teammate's email and password and returns a token that lasts 30 days. Anything else is a `401`. Outside local mode it doesn't exist (`404`) |

[API-14] Every organization, contact, deal and activity in a response includes `created_at`, `updated_at`, and the names to show for `created_by` and `updated_by` (`null` if nobody was recorded). The times are in the app's local time, because they're stored in UTC and would show an hour early in summer.

## Screens

### Sign-in screen

- [UI-19] Signed out, every address shows the sign-in screen, with no sidebar, top bar or data. It's one panel in the middle of the page: the illustration and the Accountable name, the heading "Sign in", Email, Password and a "Sign in" button. Enter submits it. After signing in, you go to the page you asked for, or the dashboard.
- [UI-19] A line under the button says "No account, or forgotten your password? Ask whoever manages Accountable for your team." There are no links to sign up or reset a password.
- [UI-19] Messages: an empty or invalid field gets one next to it, as in any form. A refused sign-in says "That email and password don't match an account. Check them and try again." If Supabase can't be reached, it says "Can't reach the sign-in service. Check your connection and try again." The email stays filled in.
- [UI-19] In local mode the first sample teammate's email and password are already filled in, so one click signs in.
- [UI-20] You stay signed in after a refresh and after closing the browser, until you sign out. If your sign-in ends or the backend refuses your token, the sign-in screen shows with "You've been signed out. Sign in again."
- [UI-20] Signing in or out in one tab does the same in this browser's other tabs.
- [UI-20] If the app can't find out whether you're signed in, such as when the backend is down or can't reach Supabase, it says so with a "Try again" button, and doesn't sign you out.

### User menu

- [UI-21] A round button with your initials, on the right of the top bar, opens a menu. The menu shows your name and email (or the email alone if you have no name), the theme choice (UI-25 in `design.md`) and "Sign out". Choosing a theme leaves the menu open.
- [UI-21] It works from the keyboard: Enter or Space opens it, the arrow keys move through it, and Escape closes it and returns to the button. A click outside closes it. Screen readers hear the button as "Your menu" with your name.
- [UI-21] "Sign out" signs you out in this browser only and shows the sign-in screen. Everything the app had loaded is cleared, so the next person to sign in never sees it.

### Who added it

- [UI-22] The details panel on each organization, contact and deal page ends with "Added by Maya Torres, 9 Dec 2026" and "Last changed by Sam Okafor, 12 Dec 2026, 14:30". The tables and the pipeline cards don't show this, as they have no room to spare; the record's page is one click away.
- [UI-23] Every timeline entry, stage changes included, and every entry in the dashboard's recent activity says who added it, such as "by Maya Torres". If someone else changed an activity later, its timeline entry also says "changed by Sam Okafor".
- [UI-22] Where nobody was recorded (C15), it says "Not recorded".
