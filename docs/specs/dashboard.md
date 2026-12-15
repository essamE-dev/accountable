# Spec: dashboard

The landing page: figures and charts on how sales are going. Part of the spec; the summary and index are in `docs/spec.md`. How charts look in dark mode (UI-18) is in `design.md`.

## Decisions

- **[C7] What "reaches a stage" means for the funnel.** A deal counts towards every stage up to the furthest one it ever reached, taken from its stage-change entries and its current stage. Lost isn't a funnel step. The funnel covers deals created in the last 12 months, the same window as the charts.
- **[C10] "Won this month" uses the close date.** Deals won and revenue won per month are grouped by the close date of Won deals, not by the date of the stage change. That matches what the user sees on the deal. Editing a Won deal's close date moves it to another month.

## API

| Method and path | What it does |
|---|---|
| `GET /api/dashboard` | [API-8] Every figure on the dashboard in one response (see Screens below) |

## Screens

### Dashboard

The landing page: how sales are going at a glance, for the whole team. [UI-13] All figures come from `GET /api/dashboard`. Charts are built with Recharts.

The page title has the date under it in Instrument Serif, with "Log activity" and "Add deal" buttons on the right.

Top row, four figure tiles: Open pipeline value (with open and late deal counts), Expected revenue, Revenue won in the last 12 months (with this month's amount), Deals won in the last 12 months (with the win rate: won out of won plus lost). The tiles count Won and Lost deals with a close date in the 12-month window up to today, so a close date edited into the future isn't counted. Numbers in JetBrains Mono.

Then three rows of two panels: the revenue line chart (wider) beside the won and lost bar chart; pipeline by stage beside the funnel; follow-ups beside recent activity.

- **Revenue won by month**: a line chart (Sea Green line, with a light fill under it) for the last 12 months, ending this month. A fixed window, with no date picker.
- **Deals won and lost by month**: a bar chart, one bar per month with won and lost stacked, Sea Green for won and Raspberry for lost, same 12 months.
- **Pipeline by stage**: a horizontal bar for each open stage in its stage colour. The pale part is the stage's value and the solid part its expected revenue, with both figures on the right.
- **Sales funnel**: the value reaching each stage, New to Won, as narrowing bars, with the share of value that made it to the next stage.
- **Follow-ups**: one list, overdue first (dated in Raspberry, "Overdue · 2 Dec") then upcoming in the next 14 days, each with a Done checkbox and a link to the contact or deal. The panel title shows how many of each.
- **Recent activity**: the latest 10 activities, including stage changes, each with a tinted icon for its type, who added it (UI-23 in `accounts.md`) and a link.

[UI-14] Each chart has a plain title, a tooltip with exact figures in pounds sterling, and a short empty state if there's no data.
