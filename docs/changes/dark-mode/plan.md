# Plan: dark mode

This plan builds what `docs/spec.md` describes for dark mode (C11, C12, SCOPE-1, UI-1, UI-11, UI-17, UI-18, VD-2, VD-3, VD-4, TS-1, CRIT-9), following `docs/changes/dark-mode/intent.md`. No code has been written yet.

How it works, in short: every colour becomes a named token in `tokens.css`. The light values stay as they are today, and one `:root[data-theme="dark"]` block gives the dark values. A small script in `index.html` sets `data-theme` on `<html>` from `localStorage` before the page draws, and a toggle at the bottom of the sidebar switches it. No new dependencies.

## 1. Files that change

### Frontend: `frontend/`

- **`index.html`**: a short inline script in `<head>` that reads the saved mode from `localStorage` (inside `try`/`catch`) and sets `data-theme="dark"` on `<html>` before anything draws (C11). An ordinary script, not a module, so it runs before the first paint.
- **`src/shared/styles/tokens.css`**: the one home for colours (VD-4).
  - The colour tokens are named by use, not by colour: `--text`, `--muted`, `--page`, `--panel`, `--column`, `--column-closed`, `--line`, `--link`, `--focus`, `--on-fill` (Midnight text on brand fills, the same in both modes), the five brand fills, the small text versions (`--green-ink` and the rest), the tints (activity icons, the late row, the drop placeholder, the hover), `--backdrop`, and the shadows.
  - Light values are exactly today's, so light mode doesn't change.
  - A `:root[data-theme="dark"]` block holds the dark values from VD-2 and C12, and sets `color-scheme: dark`, so form controls and scrollbars go dark too.
  - The sidebar keeps its own tokens (`--side`, `--side-text`), which are the same in both modes.
- **`src/shared/styles/global.css`**: every hard-coded colour is replaced by a token: about 30 places, including `#fff` panels, `rgba(7, 59, 76, …)` shadows and backdrop, `#f7fafa`, `#fdf0f3`, `#fdeaef` and the Sea Green tints. Where `var(--midnight)` means "text", it becomes `var(--text)`; where it means "text on a brand fill" or "the sidebar", it becomes `--on-fill` or `--side`. Styles for the toggle in the sidebar.
- **`src/shared/lib/stages.ts`**: stage and status `fill`, `ink` and `text` become `var(--…)` strings pointing at tokens, so the badges, column headers, funnel and pipeline-by-stage bars follow the mode with no code change where they're used.
- **`src/shared/ui/ActivityIcon.tsx`**: the four tint and ink pairs become tokens.
- **`src/features/dashboard/charts/RevenueLine.tsx`, `WonLostBars.tsx`, `PipelineByStage.tsx`**: the series colours, axis text, grid lines, cursor, dot fill and legend swatches become `var(--…)` (UI-18). `RevenueLine` already passes `var(--mono)` to Recharts, so SVG attributes taking `var()` is proven in this code.
- **`src/shared/theme/theme.ts`** (new): the storage key, `readMode()` (light unless `"dark"` is saved; storage errors count as light), `saveMode()`, `applyMode()` (sets or removes `data-theme` on `<html>`), and a `useMode()` hook for the toggle.
- **`src/shared/theme/ThemeToggle.tsx`** (new): the switch from UI-17. A moon icon, the fixed label "Dark mode" and a small on/off switch, as a button with `role="switch"` and `aria-checked`, using a Lucide icon that is already installed. (Changed after review from a button whose label swapped to "Light mode" with `aria-pressed`, which a screen reader announced as "Light mode, pressed" while dark mode was on.)
- **`src/shared/layout/Sidebar.tsx`**: renders `ThemeToggle` at the bottom, above the "Local data, saved on this computer" line.
- New and changed tests are listed under Proof.

### Checks: `scripts/`

- **`scripts/check-colours.mjs`** (new) and **`scripts/check.mjs`**: a check that fails if a hex colour, `rgb()` or `rgba()` appears in `frontend/src` outside `tokens.css` (test files and `src/test/` excepted). The intent asks for no scattered colours, and a tool can catch that, so it goes into `npm run check` (and so `check:quick`, CI and the Stop hook) rather than relying on review. It uses only Node, so there's no new dependency.

### End-to-end: `e2e/`

- **`e2e/theme.spec.ts`** (new): the dark mode test (see Proof).

### Docs

- **`docs/changes/dark-mode/`**: `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` (criterion 3 of the intent, CRIT-9).
- **`docs/STATUS.md`**: what was done and the result.
- **`docs/TECH_STACK.md`**: one line on the colour check in the Checks list.
- **`docs/spec.md`**: already updated on this branch. Add the colour check to CMD-1 when it's built.
- **`docs/changes/dark-mode/intent.md`**: fix its "What dark mode looks like" decision so it matches the brand and the spec (black panels on a `#04232E` page), once the person agrees.

Nothing in `backend/` changes.

## 2. Order of work

Each phase ends with `npm run check:quick` passing, and phase 4 with `npm run check`.

### Phase 0: light mode baseline

Before any change, take Playwright screenshots of every page in light mode at 1440px: the dashboard, each table, each record page, the pipeline, plus an open drawer, an open delete dialog and a chart tooltip. Save them in the scratchpad, not the repo. These are what phases 1 and 3 are compared against. The sample data's dates are relative to today, so all the comparisons happen on the same day.

### Phase 1: every colour becomes a token, light mode unchanged (VD-4)

1. Add the named-by-use tokens to `tokens.css`, with today's light values.
2. Replace every hard-coded colour in `global.css`, `stages.ts`, `ActivityIcon.tsx` and the three charts with tokens.
3. Add `scripts/check-colours.mjs` to `npm run check`. It passes when this phase is done.
4. Take the phase 0 screenshots again and compare them pixel for pixel. There must be no difference. Nothing else in this phase changes how anything looks.

### Phase 2: the mode switch (C11, UI-17)

1. Write `theme.ts` and its tests.
2. Add the inline script to `index.html`.
3. Build `ThemeToggle` and put it in the sidebar.
4. Add the `:root[data-theme="dark"]` block with the VD-2 and C12 values for the main surfaces and text: page, panels, columns, text, muted text, links and focus, Raspberry text.
5. Re-take the light screenshots. Only the sidebar's bottom (the toggle) may differ.

### Phase 3: every screen in dark mode (UI-1, UI-11, UI-18, VD-3)

Go through every screen and state in dark mode and give the rest of the tokens dark values:

- the activity icon tints
- the late row tint
- the drop placeholder
- hover states
- the drawer and dialog backdrop
- form fields, field messages and disabled fields
- the search box
- the filter chips
- chart axes, grid lines, cursor, tooltip and empty states
- the follow-ups list
- the dragged card's lift

Check each text colour against C12. Then run the light comparison once more.

### Phase 4: tests, screenshots and finish (TS-1, CRIT-9)

1. Write `e2e/theme.spec.ts` and the remaining unit tests.
2. Save the four screenshots in `docs/changes/dark-mode/`.
3. Check every screen by eye in both modes, with the console open.
4. Update `docs/STATUS.md` and `docs/TECH_STACK.md`, and add the colour check to CMD-1 in the spec.
5. Run `npm run check`.

## 3. Risks

- **Light mode drifting while colours move into tokens.** About 60 colour values move. One wrong token (for example `--text` where Midnight on a fill was meant) would change light mode quietly. *Handled by* the pixel-for-pixel comparison against the phase 0 baseline, after phases 1, 2 and 3.
- **`--midnight` means three things today:** body text, text on brand fills, and the sidebar. In dark mode, only body text changes. *Handled by* splitting it into `--text`, `--on-fill` and `--side` in phase 1, and checking each use as it moves.
- **A light flash before dark mode applies.** If the mode were set from React, the first paint would be light. *Handled by* the inline script in `index.html`, and an end-to-end check that `<html>` is already dark at readyState "interactive", before the app's module runs.
- **The storage key written in two places** (`index.html` and `theme.ts`), which could drift apart. *Handled by* a unit test that reads `index.html` and checks that it uses the same key and attribute as `theme.ts`.
- **`localStorage` not available** (blocked site data, or a private window in some browsers). *Handled by* `try`/`catch` around every read and write, falling back to light. Unit tested.
- **Recharts and CSS variables.** Recharts passes colours to SVG attributes, and the tooltip is HTML. Chrome resolves `var()` in SVG presentation attributes (the existing `var(--mono)` proves it). If a prop doesn't, the fallback is a class with CSS (for example `.recharts-cartesian-grid line`), not a hard-coded colour.
- **Tints made for white panels.** The activity icon backgrounds, the late row (`#fdf0f3`) and the Sea Green drop space are pale tints that would glare on black. They need their own dark values, and the coloured text on them must still pass 4.5:1. *Handled by* the contrast unit test, which covers these pairs.
- **Shadows don't show on dark surfaces.** The soft panel shadow (VD-3 allows separation by colour) and the dragged card's lift. Panels stand apart by colour in dark mode. The dragged card needs a dark mode lift that still reads as lifted, checked by eye.
- **Panels darker than the page.** The brand puts black panels on a `#04232E` page, which is the opposite of light mode, where panels are lighter. This follows the brand as the spec requires, but the intent's own decision still says otherwise. That line needs fixing, and the result needs a careful look at the screenshots.
- **The new colour check flagging code that is fine,** such as colour values in tests or a hex string that isn't a colour. *Handled by* leaving out test files and `src/test/`, and matching only colour-shaped values.
- **One test's mode leaking into another.** Each Playwright test gets a fresh browser context, so `localStorage` starts empty. In Vitest, `theme` tests clear `localStorage` and the `data-theme` attribute after each test.

## 4. Proof

### Frontend unit tests (Vitest)

- **`shared/theme/theme.test.ts`** (new):
  - `readMode()` is light with nothing saved, with an unknown value saved, and when `localStorage` throws, and dark when `"dark"` is saved.
  - `saveMode()` stores the choice and doesn't throw when storage fails.
  - `applyMode()` sets and removes `data-theme` on `<html>`.
  - `index.html`'s inline script uses the same storage key and attribute.
- **`shared/theme/ThemeToggle.test.tsx`** (new):
  - In light mode it's a "Dark mode" switch with `aria-checked="false"`.
  - Clicking it, or pressing Enter or Space on it, switches to dark, saves the choice, sets `data-theme` and turns `aria-checked="true"`.
  - Clicking again switches back.
  - It starts in dark mode when dark is saved.
- **`shared/styles/tokens.test.ts`** (new): reads `tokens.css` and works out WCAG contrast ratios for every text and background pair in both modes:
  - text and muted text on page, panel and column
  - links, and each small text brand colour, on page and panel
  - the activity icon inks on their tints
  - Raspberry text on the late row
  - Midnight on each brand fill
  - white on the darker C2 fills

  Each must be at least 4.5:1, which proves C2 and C12. It also checks that the light values are today's values.
- **`shared/layout/Sidebar.test.tsx`**: the sidebar has the toggle below the five sections.
- **`app/App.test.tsx`**: still passes, since every route renders with the toggle present.
- The existing page tests (`*Pages.test.tsx`, `PipelinePage.test.tsx`, `DashboardPage.test.tsx`) still pass unchanged. That shows the colour change didn't break anything they check.

Frontend unit coverage stays at 80% or more.

### End-to-end tests (Playwright with Chrome)

- **`e2e/theme.spec.ts`** (new), from fresh sample data with an empty `localStorage`:
  1. The dashboard opens in light mode: `<html>` has no `data-theme`, the page background is `#F0F4F5`, and the "Dark mode" switch is off (`aria-checked="false"`).
  2. Clicking the toggle turns dark with no reload: `data-theme="dark"`, page `#04232E`, panels black, and the switch is on (`aria-checked="true"`).
  3. After a reload it's still dark, and `<html>` is already dark at readyState "interactive", before the app's module runs (no light flash). (Changed while building from `DOMContentLoaded`, because module scripts run before that event.)
  4. Organizations, Contacts, Deals, a record page and the Pipeline each open in dark mode.
  5. On those pages, an open drawer and an open delete dialog have black panels, and a chart tooltip is Midnight with Sea Mist text (UI-18).
  6. Switching back gives light mode, and after a reload it's still light.
  7. No console errors or warnings in either mode (the shared fixture in `helpers.ts`).
- **Every existing e2e spec** still passes unchanged in light mode, which is the default, so the whole suite also checks that light mode still works.

### Checks

- `npm run check` passes, including the new colour check (`scripts/check-colours.mjs`), with no rule weakened.
- CI runs the same on push.

### Checked by hand

- Light mode matches the phase 0 baseline screenshots pixel for pixel, apart from the toggle.
- Every screen and state in dark mode, checked by eye with the console open: all five sections, record pages, the drawer, dialogs, field messages, a refused save, chart tooltips, dragging a card, and keyboard focus on the toggle.
- The four screenshots in `docs/changes/dark-mode/`, compared with the brand: Sea Mist text, Midnight sidebar, brand fills unchanged.
- The result is noted in `docs/STATUS.md` (CRIT-8, CRIT-9).
