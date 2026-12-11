# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` from the repo root before saying a piece of work is done. It runs every test in order: backend unit tests (pytest), frontend unit tests (Vitest), then the end-to-end tests (Playwright, in Chrome). It stops at the first suite that fails and exits non-zero, so a run only passes if every test passes. It starts its own servers and uses its own database, so nothing else needs to be running.
