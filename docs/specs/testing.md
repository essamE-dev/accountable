# Spec: testing and acceptance criteria

What the tests cover, and what the product must do to be accepted. Part of the spec; the summary and index are in `docs/spec.md`.

## Testing

- [TS-1] **Backend (pytest)**: every business rule (the BR requirements in the area files), with a fresh temporary database per test. Probability on stage change, Won and Lost close dates, `is_late`, stage-change entries, card positions and renumbering, each delete rule including activities on both a contact and a deal, validation messages, the dashboard figures against hand-counted data, and the seed counts.
- [TS-1] **Frontend (Vitest)**: money and date formatting, the Zod form rules, the optimistic total update on the board, and the funnel and chart data shaping. Every page is also rendered with a fake API (`frontend/src/test/app.tsx`) to check what it shows and what it sends when adding, editing, deleting, logging activities, ticking follow-ups and moving cards. The mode toggle is checked to switch the mode, save the choice and start from a saved choice.
- [TS-1] **End to end (Playwright, installed Chrome)**: starts the backend on its own test database and the frontend, seeds, then walks through each acceptance criterion: land on the dashboard; add, search, sort, edit and delete each record type and see it survive a reload; a refused save with field messages; the delete dialog's wording and result; the contact status filter; drag a card to another column and within a column, reload, and check the stage, probability, place and totals; move a deal to Won; log an activity on a deal naming a contact and see it in both timelines and on the organization's page; mark a follow-up done; switch to dark mode, reload and find it still dark, then switch back; and no console errors on any page, in either mode.

Criterion 8 (a person using it end to end in a real browser and checking each screen by eye) is done by hand, and noted in `docs/STATUS.md`.

## Acceptance criteria

What the product must do, and what proves it.

| Criterion | Covered by |
|---|---|
| [CRIT-1] Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen. | `platform.md`; e2e start-up test |
| [CRIT-2] Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Saving with a required field missing or invalid is refused, with a message by the field. Deleting asks first, says what happens to linked records, and does what it said. The reset command brings back the sample data. | `shared.md`, `organizations.md`, `contacts.md`, `deals.md`; backend and e2e tests |
| [CRIT-3] Contacts can be filtered by status, and each record's page shows the records it's linked to. An organization's page shows the activities of its contacts and deals in one timeline. | `contacts.md`, `organizations.md`, `shared.md`; e2e |
| [CRIT-4] Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out. A deal moved to Won gets 100% and a close date of today (unless already past), and stops being late. | `deals.md`, `pipeline.md`; backend, Vitest and e2e |
| [CRIT-5] An activity or follow-up logged on a contact or deal appears in its timeline, newest first (in both, if it names both), and so does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done. | `activities.md`, `deals.md`, `dashboard.md`; backend and e2e |
| [CRIT-6] The dashboard's figures match the data, its monthly charts cover the last 12 months, and they reflect a deal marked won or a new follow-up. | `dashboard.md`; backend and e2e |
| [CRIT-7] Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually striking, with a line chart, a bar chart and a visual of the pipeline. | `design.md`; checked by eye |
| [CRIT-8] Someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough. | Testing above, by hand |
| [CRIT-9] A toggle in the sidebar switches every page between light and dark mode, and the choice is still there after a reload. Light mode is the default and looks as it did before. In dark mode, text meets the same contrast rules as light mode, and charts, dialogs and messages follow the mode. Screenshots of the dashboard and the pipeline in both modes are in `docs/changes/dark-mode/`. | `design.md`; Vitest, e2e and checked by eye |
