# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It's a short summary of the whole product as it is today, with an index of the area files. Together with them, it's the source of truth.
- `docs/specs/<area>.md`: the detail of each product area, such as `docs/specs/deals.md`. After `docs/spec.md`, read only the area files the current change touches. The index in `docs/spec.md` says what each one covers.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/STANDARDS.md`: the coding standards every change follows
- `docs/changes/<branch name>/`: one folder per change, named after its git branch, with the change's `intent.md` (what and why) and `plan.md` (how it's built). Read only the current branch's folder. The others are history, so leave them alone.

A change updates the spec on its branch, so that once merged the spec describes the product with the change in it. Keep every spec file the change affects up to date in the same change: each area file whose behaviour it changes, and `docs/spec.md` too when the summary, the scope, "Not built yet" or the index changes (a new area file goes in the index). Requirement IDs are unique across all the spec files.

When the build departs from the plan or the spec (a new colour, a changed test, a behaviour decided while building), update the affected spec files and the change's `plan.md` in the same step, not only `docs/STATUS.md`. A note in STATUS alone leaves the spec out of date.

Update `docs/STATUS.md` when you finish a piece of work

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md` to improve the harness.

## Testing and checks

Run `npm run check` from the repo root before saying a piece of work is done. It runs every check and fails if any fails: Prettier, ESLint and `tsc` for the frontend, `ruff format`, `ruff check` and `ty` for the backend, a check that no colour value appears in `frontend/src` outside `tokens.css`, a cyclomatic complexity limit of 15 per function, gitleaks for secrets, then `npm test` with at least 80% unit test coverage. `npm run check:quick` skips the end-to-end tests, for quick feedback while working. `npm run format` fixes the formatting. Fix what the checks find without weakening a rule; if a rule doesn't suit the project, ask the user first.

`npm test` runs the tests alone. It runs every test in order: backend unit tests (pytest), frontend unit tests (Vitest), then the end-to-end tests (Playwright, in Chrome). It stops at the first suite that fails and exits non-zero, so a run only passes if every test passes. It starts its own servers and uses its own database, so nothing else needs to be running.

See each new or changed test fail before trusting it: break the code it covers for a moment, run the test, then put the code back. A test can pass while checking the wrong thing. For example, the 1024px test once measured the sign-in screen instead of each page, and two "answers late" tests ran against a fake API that didn't wait.
