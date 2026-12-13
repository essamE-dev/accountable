# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it is today, and it's the source of truth.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/STANDARDS.md`: the coding standards every change follows
- `docs/changes/<branch name>/`: one folder per change, named after its git branch, with the change's `intent.md` (what and why) and `plan.md` (how it's built). Read only the current branch's folder. The others are history, so leave them alone.

A change updates `docs/spec.md` on its branch, so that once merged the spec describes the product with the change in it.

When the build departs from the plan or the spec (a new colour, a changed test, a behaviour decided while building), update `docs/spec.md` and the change's `plan.md` in the same step, not only `docs/STATUS.md`. A note in STATUS alone leaves the spec out of date.

Update `docs/STATUS.md` when you finish a piece of work

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md` to improve the harness.

## Testing and checks

Run `npm run check` from the repo root before saying a piece of work is done. It runs every check and fails if any fails: Prettier, ESLint and `tsc` for the frontend, `ruff format`, `ruff check` and `ty` for the backend, a check that no colour value appears in `frontend/src` outside `tokens.css`, a cyclomatic complexity limit of 15 per function, gitleaks for secrets, then `npm test` with at least 80% unit test coverage. `npm run check:quick` skips the end-to-end tests, for quick feedback while working. `npm run format` fixes the formatting. Fix what the checks find without weakening a rule; if a rule doesn't suit the project, ask the user first.

`npm test` runs the tests alone. It runs every test in order: backend unit tests (pytest), frontend unit tests (Vitest), then the end-to-end tests (Playwright, in Chrome). It stops at the first suite that fails and exits non-zero, so a run only passes if every test passes. It starts its own servers and uses its own database, so nothing else needs to be running.
