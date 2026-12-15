# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong. Read the tests too: each should fail if the code it covers is broken.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the spec and plan.md:** the change does what the spec and the current change's `docs/changes/<branch name>/plan.md` say, with nothing missing and nothing extra. The spec is `docs/spec.md` (the summary and index) and the area files in `docs/specs/`. Use the index to find the area files for every part of the product the change touches, and check against those.
- **Follows STANDARDS.md:** the code follows the coding standards in `docs/STANDARDS.md`.
- **Described by the spec:** flag any code whose behavior the spec doesn't describe in the area file for that part of the product. Either the spec needs updating or the code shouldn't be there. Check that the change updated every area file its behavior affects, and `docs/spec.md` too if the summary, scope, "Not built yet" or index changed (a new area file must be in the index). Check that new requirement IDs aren't already used in another spec file. Read this change's notes in `docs/STATUS.md` ("different from the plan", "changed after review") and check that each one is also in the right area file and `plan.md`, and that the tests agree with them.

## Before reporting a finding

- **Prove it.** Follow the code until you can name the input or state that makes it go wrong. If it depends on a value, such as a date, read the code that sets that value. If you still can't tell, list it under "could not check", not as a finding.
- **Check it isn't already settled.** Read all of this change's notes in `docs/STATUS.md` and all of its `plan.md`. Don't report something they already accept or leave for later, unless you have new evidence that it's worse than they say.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.