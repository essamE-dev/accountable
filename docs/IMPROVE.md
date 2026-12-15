# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings (check each against the code first, as a wrong finding is a fault in the review), what the person corrected, what the checks caught, and any hook or check that failed for a reason other than the code (for example, run from the wrong folder). Read "Different from the plan" in the change's `plan.md` and its notes in `docs/STATUS.md`, which record most of these.
2. For a mistake that has happened twice, in this change or across changes (the earlier "Harness improved" notes in `docs/STATUS.md` help to spot these), add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
   A fault in the harness itself, such as a hook or check that gives a wrong result, gets fixed the first time.
3. Remove anything out of date in AGENTS.md, docs/REVIEW.md, docs/TECH_STACK.md and this file, such as a list of checks that misses a new one. Compare them with what really runs: `scripts/check.mjs`, `lefthook.yml`, `.claude/` and `.github/workflows/`.
4. Run `npm run check`. Note its result, what you changed, and anything you suggested to the person (including earlier suggestions still open), in docs/STATUS.md.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
