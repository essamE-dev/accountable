# Spec: layout and visual design

The app's frame (sidebar, top bar, main area, panels), the theme, how money and dates are shown, and the fonts, colours and design rules. Part of the spec; the summary and index are in `docs/spec.md`. The look follows the brand skill (`.claude/skills/brand`).

## Decisions

- **[C1] Brand fonts work offline.** The brand fonts come from Google Fonts, but local mode must work with no internet. Instrument Sans, Instrument Serif and JetBrains Mono are bundled with the app (the `@fontsource` npm packages), so nothing loads from Google at run time.
- **[C2] Darker brand colours for small text.** Measured against WCAG AA (4.5:1 for normal text):
  - White text on Cerulean `#118AB2` is 3.96:1, and on Raspberry `#EF476F` it's 3.62:1. Both pass only for large or bold text (3:1).
  - Sea Green, Marigold and Coral are under 2.4:1 as text on white, which the brand already warns about.
  The brand colours are used as they are for fills (chart bars, column headers, badge backgrounds with Midnight text, large numbers). Small text and small badges with white text use these darker versions: Sea Green `#057A5C` (5.3:1 on white), Marigold `#8A5A00` (5.9:1), Coral `#B4492A` (5.4:1), Cerulean `#0E7A9E` (4.9:1), Raspberry `#C8284F` (5.4:1).
- **[C3] Six stages, five brand colours.** The brand order (Sea Green, Marigold, Coral, Cerulean, Raspberry) covers five things side by side, and the pipeline has six stages. Won is Sea Green and Lost is Raspberry, because their meaning matters most. The open stages run New: Sea Mist `#CDD8DB`, Qualified: Cerulean, Proposal: Marigold, Negotiation: Coral. This bends the brand's ordering rule on purpose.
- **[C11] The theme is remembered by the browser.** The choice of Light, Dark or System is saved in the browser's `localStorage`, not with the person, so it stays through signing out and the sign-in screen follows it too. It's applied before the page first draws, so a dark page never flashes light. Another browser, or cleared site data, starts in Light, which is the default until someone chooses. A choice of dark made with the old sidebar switch still counts. The device's own setting is followed only when System is chosen.
- **[C12] Small text on dark surfaces.** Measured against WCAG AA (4.5:1 for normal text) on the dark page `#04232E`, the black panels and the Midnight `#073B4C` pipeline columns:
  - Sea Green (6.4:1 or more), Marigold (7.5:1 or more) and Coral (5.1:1 or more) pass as they are, so they're used unchanged for small text in dark mode.
  - Cerulean `#118AB2` (3.1:1 on Midnight) and Raspberry `#EF476F` (3.3:1 on Midnight) don't pass everywhere. Small text uses lighter versions: Cerulean `#5BBCE0` (5.6:1 or more) and Raspberry `#F47A95` (4.6:1 or more).
  - Body text is Sea Mist `#CDD8DB` (8.3:1 or more), and muted text is Sea Mist at 70% (4.9:1 or more).
  Fills, and badges with their own background (Midnight text on a brand fill, white bold text on Raspberry, the darker C2 fills with white text), are the same in both modes, because their contrast doesn't depend on the page behind them.

## Screens

The design is mockup 1, "Calm": `docs/mockups/1-calm/` (HTML and screenshots of the dashboard and pipeline). The real screens look like it, with the top bar and user menu added since. Mockups 2 and 3 were not chosen and are kept only for reference.

### Layout

- [UI-1] A left sidebar, 240px wide, on a Midnight `#073B4C` panel: the Accountable name with a small rounded crop of the illustration in `assets/accountable.jpg` at the top, then Dashboard, Organizations, Contacts, Deals and Pipeline, each with an icon (Lucide). The current page is shown with a Sea Green filled pill with Midnight text, not a side stripe.
- [UI-17] Retired: the sidebar's "Dark mode" switch is replaced by the theme choice in the user menu (UI-25).
- [UI-29] In local mode the bottom of the sidebar says "Local data, saved on this computer". Otherwise there's nothing below the five sections.
- [UI-24] A top bar runs across the main area on every page, above the page title: the search box on the left (`search.md`) and the user menu's round initials button on the right (`accounts.md`). It stays in view as the page scrolls. It has the page background, with no border, line or shadow under it. At 1024px the search box gets narrower and both still fit.
- [UI-25] The user menu has a Theme choice of Light, Dark and System, with the current one marked by a tick as well as by colour. Choosing one changes the whole app at once, with no reload, and is remembered (decision C11). System follows the device's light or dark setting, and changes with it while the app is open.
- [UI-1] The main area has the page background (`#F0F4F5` in light mode, `#04232E` in dark mode, see VD-2), a page title in Instrument Sans, and the page's main action button on the right of the title ("Add organization", "Add deal").
- [UI-1] Content sits in panels (white in light mode, black in dark mode) with 12px rounded corners and no outline. Panels are separated from the page by colour and, in light mode, a very soft shadow, never by a one-edge border or a rule across the top of the page.

### Charts, dialogs and forms in dark mode

[UI-18] Charts follow the mode: the series keep their brand colours, while axis labels, grid lines and empty states take the mode's text, muted text and panel colours. Chart and money tooltips stay on a Midnight `#073B4C` panel in both modes, so they stand out from the black panels in dark mode: white text with Sea Mist titles in light mode, Sea Mist text with Sea Mist at 70% titles in dark mode. Dialogs, the drawer, form fields, field messages and error messages follow the mode too, and the backdrop behind dialogs and the drawer is Midnight at 32% in light mode and 60% in dark mode.

### Money, dates and numbers

- [UI-15] Money is always "£12,500" or, in tight spaces like cards and chart axes, "£12.5k". Both carry the pound sign. [UI-16] Hovering a short figure shows the full one.
- [UI-15] Dates are shown as "9 Dec 2026". Times as "9 Dec 2026, 14:30".
- [UI-15] Probability is shown as "50%".

## Visual design

From the brand skill, which takes priority over any general design guidance.

### Fonts

- [VD-1] Instrument Sans for headings and body. Page titles 28px semibold, panel titles 16px semibold, body 14px.
- [VD-1] Instrument Serif only as an accent, for example the dashboard's date line under the title.
- [VD-1] JetBrains Mono for money, counts, percentages and dates in tables and tiles.

### Colours

[VD-2] Colours by use:

| Use | Light mode | Dark mode |
|---|---|---|
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Muted text | Midnight at 65% | Sea Mist at 70% |
| Page background | `#F0F4F5` | `#04232E` |
| Panels and cards | `#FFFFFF` | `#000000` |
| Pipeline columns | `#E5ECEE` | Midnight `#073B4C` |
| Primary buttons | Sea Green `#06D6A0` with Midnight text | the same |
| Links and focus rings | Cerulean `#0E7A9E` | Cerulean `#5BBCE0` |
| Errors, late, overdue, delete | Raspberry: `#EF476F` fills with white bold text, `#C8284F` for small text | `#EF476F` fills with white bold text, `#F47A95` for small text |
| Sidebar | Midnight panel, Sea Mist `#CDD8DB` text | the same |

Stage colours (see decision C3): New Sea Mist, Qualified Cerulean, Proposal Marigold, Negotiation Coral, Won Sea Green, Lost Raspberry. Status colours for contacts: Lead Marigold, Qualified Cerulean, Customer Sea Green.

Small text on light backgrounds uses the darker versions in decision C2, and on dark backgrounds the versions in decision C12.

[VD-5] The parts added with sign-in and search:

- The initials button is Sea Green with Midnight text.
- The search dropdown and the user menu are panels: rounded, no outline, with a soft shadow. They're white in light mode. In dark mode they're `#0B3140`, the same as a lifted card, so they stand out from the black panels they open over.
- The highlighted search result or menu item is Sea Green with Midnight text, like the current page in the sidebar. The current theme's name and tick are the small-text Sea Green for the mode (C2, C12).
- All their text, the sign-in screen's, and the "Added by" and "Last changed by" lines, is at least 4.5:1 in both modes. Muted text doesn't reach that in light mode, so secondary lines such as a result's detail use the normal text colour at a smaller size.

[VD-4] Every colour is a token in one file (`frontend/src/shared/styles/tokens.css`), with the light values as the default and the dark values in one block that applies when the app is dark, whether by choice or through System. Components, charts and the stage and activity colours use the tokens, never their own colour values, so there are no dark mode overrides scattered through the code. Light mode looks exactly as it did before dark mode, apart from the top bar and what's in it.

### Rules

- [VD-3] No gradients, except the light flat fill under the revenue line chart (in both modes).
- [VD-3] No one-edge borders on panels or cards, and no line across the top of the page.
- [VD-3] Rounded panels with no outline.
- [VD-3] Plain business labels: "Add deal", "Save", "Delete contact". No exclamation marks.
