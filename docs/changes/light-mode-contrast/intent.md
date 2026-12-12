# Intent: light mode contrast

## Problem

`docs/spec.md` holds small text to WCAG AA, 4.5:1 for normal text (decision C2). Dark mode meets it everywhere, but light mode doesn't. These pairs were measured from `tokens.css` while building dark mode:

- Muted text (Midnight at 65%): 4.25:1 on white panels, 4.07 on the page and 3.94 on the pipeline columns. It's used on every page, for labels, dates, counts, table headings and hints.
- Links and focus rings (Cerulean `#0E7A9E`): 4.41:1 on the page, for example the "All deals" link at the top of a record page, and 4.09 on the columns.
- The call icon on its tint: 4.23:1.
- Chart axis labels (Midnight at 60%): about 3.6:1.
- The sidebar's "Local data, saved on this computer" line (Sea Mist at 60%): 4.0:1, in both modes.
- White text on the Cerulean and Raspberry fills, on the Qualified and Lost badges, column headers and funnel bars, the Late badge and the Delete button: 3.96 and 3.62:1. This text is 12px to 14px, so it needs 4.5:1. C2 says small badges with white text use the darker fills, but they use the brand fills.

## Proposed outcome

Every text pair in light mode passes 4.5:1, as dark mode does, with the smallest visible change.

## Constraints

- Change token values in `tokens.css` wherever possible, rather than styles.
- Dark mode changes only where a colour is shared by both modes: the sidebar line and the white text fills.
- Brand fills with no text on them keep the brand colours: chart bars, the pipeline-by-stage bars and the won and lost chart.
- No new dependencies.

## Proposed decisions

To agree before planning:

- **Muted text:** Midnight at 72%. It passes on the page, panels and columns.
- **Links, focus rings and the call icon:** Cerulean `#0D7193`, 4.6:1 or more on the page, the columns and the call icon's tint.
- **Chart axis labels:** the muted text colour.
- **Sidebar line:** Sea Mist at 70%.
- **White text on Cerulean and Raspberry:** the darker C2 fills, `#0E7A9E` (4.9:1) and `#C8284F` (5.4:1), wherever white text sits on them. Midnight text on the brand fills would be worse (3.05 and 3.34:1).

## Not in this change

- Any other colour change.
- Large text, such as page titles and tile figures, which already passes.

## Success criteria

1. `tokens.test.ts` checks every text pair at 4.5:1 in both modes, with the same list for each, and passes.
2. `npm run check` passes.
3. Light mode screenshots of the dashboard, a table, a record page and the pipeline, before and after, are saved in `docs/changes/light-mode-contrast/`.
