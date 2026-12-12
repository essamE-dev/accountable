# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

Answers to the questions raised when reading this intent with `docs/spec.md`:

- **Where the toggle goes:** at the bottom of the sidebar, below the five sections. The sidebar is on every page, so one toggle covers them all, and the page headers stay as they are.
- **How the choice is remembered:** in the browser (localStorage), with no backend or database change. It is applied before the first paint, so a dark choice never flashes light. Another browser, or cleared site data, starts in light mode.
- **What dark mode looks like:** as the brand sets out. The page is `#04232E` with black panels and cards, Sea Mist text, and Midnight `#073B4C` pipeline columns. The sidebar is Midnight in both modes. Brand fills (stage colours, chart bars, Sea Green buttons) stay as they are, and small text uses lighter versions that pass WCAG AA (4.5:1) on the dark surfaces.
- **The toggle:** a "Dark mode" switch with a moon icon, which a screen reader announces as "Dark mode, switch, on" or "off". The label stays the same in both modes, so it never reads as the opposite of the current state.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
