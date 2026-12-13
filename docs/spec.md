# Spec: Accountable

This file describes Accountable as it is today: what it's for, what it does and how it looks. It's the source of truth for the product. A change updates it on its own branch, so that once the change is merged this file describes the product with that change in it. The stack is in `docs/TECH_STACK.md`, and the look follows the brand skill (`.claude/skills/brand`).

Each requirement has an ID in square brackets, such as `[BR-3]`. The prefixes are: C (decisions), SCOPE, DM (data model), BR (business rules), API, UI (screens), VD (visual design), SD (sample data), CMD (commands), TS (testing) and CRIT (acceptance criteria). IDs are never reused or renumbered. A new requirement takes the next free ID, and the change's `plan.md` says which phase builds it and which test proves it.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## What Accountable is

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

It has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline (section 5), built on four kinds of record: organizations, contacts, deals and activities (section 2).

### Users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved.

### Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.

### Not built yet

Sign-in, user accounts or several users; a record of who did what; following the device's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; making Accountable available beyond the computer it runs on.

## Decisions

Choices made where the requirements alone didn't settle the answer. The rest of the spec follows them.

1. **[C1] Brand fonts work offline.** The brand fonts come from Google Fonts, but the app must work with no internet. Instrument Sans, Instrument Serif and JetBrains Mono are bundled with the app (the `@fontsource` npm packages), so nothing loads from Google at run time.
2. **[C2] Darker brand colours for small text.** Measured against WCAG AA (4.5:1 for normal text):
   - White text on Cerulean `#118AB2` is 3.96:1, and on Raspberry `#EF476F` it's 3.62:1. Both pass only for large or bold text (3:1).
   - Sea Green, Marigold and Coral are under 2.4:1 as text on white, which the brand already warns about.
   The brand colours are used as they are for fills (chart bars, column headers, badge backgrounds with Midnight text, large numbers). Small text and small badges with white text use these darker versions: Sea Green `#057A5C` (5.3:1 on white), Marigold `#8A5A00` (5.9:1), Coral `#B4492A` (5.4:1), Cerulean `#0E7A9E` (4.9:1), Raspberry `#C8284F` (5.4:1).
3. **[C3] Six stages, five brand colours.** The brand order (Sea Green, Marigold, Coral, Cerulean, Raspberry) covers five things side by side, and the pipeline has six stages. Won is Sea Green and Lost is Raspberry, because their meaning matters most. The open stages run New: Sea Mist `#CDD8DB`, Qualified: Cerulean, Proposal: Marigold, Negotiation: Coral. This bends the brand's ordering rule on purpose.
4. **[C4] Dragging an orphaned deal.** A deal left without an organization or main contact has to get one on its next edit, but dragging it on the board doesn't count as an edit. Moving a card changes only its stage and place, so a drag is never refused. The form is where the missing fields are asked for.
5. **[C5] Leaving Won or Lost.** Moving a deal to Won sets the close date to today. If it's then moved back to an open stage, the date is kept as it is, so the deal may show as late straight away. Editing the date fixes it.
6. **[C6] Deal contact from a different organization.** The deal form only offers contacts from the chosen organization, but the API doesn't enforce it, because a contact can move to another organization later. An activity on a deal can name any contact, and the deal's organization's contacts are listed first.
7. **[C7] What "reaches a stage" means for the funnel.** A deal counts towards every stage up to the furthest one it ever reached, taken from its stage-change entries and its current stage. Lost isn't a funnel step. The funnel covers deals created in the last 12 months, the same window as the charts.
8. **[C8] What "today" means.** Late deals, overdue follow-ups and the 12-month window use the computer's local date. Close dates and follow-up dates are plain dates with no time, and an activity's "when" is a local date and time.
9. **[C9] Sample data doesn't go stale.** The seed builds every date relative to the day it runs, so after `npm run seed` the data always covers the last 12 months up to today.
10. **[C10] "Won this month" uses the close date.** Deals won and revenue won per month are grouped by the close date of Won deals, not by the date of the stage change. That matches what the user sees on the deal. Editing a Won deal's close date moves it to another month.
11. **[C11] The mode is remembered by the browser.** The light or dark choice is saved in the browser's `localStorage`, not in the database, so there's no backend change. It's applied before the page first draws, so a dark choice never flashes light. Another browser, or cleared site data, starts in light mode. The device's own dark mode setting is ignored: light is the default until the toggle is used.
12. **[C12] Small text on dark surfaces.** Measured against WCAG AA (4.5:1 for normal text) on the dark page `#04232E`, the black panels and the Midnight `#073B4C` pipeline columns:
   - Sea Green (6.4:1 or more), Marigold (7.5:1 or more) and Coral (5.1:1 or more) pass as they are, so they're used unchanged for small text in dark mode.
   - Cerulean `#118AB2` (3.1:1 on Midnight) and Raspberry `#EF476F` (3.3:1 on Midnight) don't pass everywhere. Small text uses lighter versions: Cerulean `#5BBCE0` (5.6:1 or more) and Raspberry `#F47A95` (4.6:1 or more).
   - Body text is Sea Mist `#CDD8DB` (8.3:1 or more), and muted text is Sea Mist at 70% (4.9:1 or more).
   Fills, and badges with their own background (Midnight text on a brand fill, white bold text on Raspberry, the darker C2 fills with white text), are the same in both modes, because their contrast doesn't depend on the page behind them.

## 1. Scope

[SCOPE-1] Everything in this spec, for one user on one computer, in light mode and dark mode, on laptop and desktop screens (1280px wide and up, still usable at 1024px). Nothing under "Not built yet" is in the product.

## 2. Data model

[DM-1] SQLite, one file at `backend/data/accountable.db` (path can be changed with the `ACCOUNTABLE_DB` environment variable, which is how tests get their own database). Tables are defined with SQLAlchemy Core. Every table has `id` (integer, primary key), `created_at` and `updated_at` (UTC timestamps).

### organizations

A company we do business with. An organization has many contacts and many deals.

| Column | Type | Rules |
|---|---|---|
| name | text | required, trimmed, not blank |
| website | text, nullable | [DM-3] if given, a valid `http` or `https` address. `acme.com` is accepted and saved as `https://acme.com` |
| industry | text, nullable | [DM-4] free text, the form suggests the values already used |
| notes | text, nullable | |

### contacts

A person we deal with. A lead is a contact with the lead status, so there's no separate list of leads.

| Column | Type | Rules |
|---|---|---|
| name | text | required |
| email | text | required, valid email address |
| phone | text, nullable | |
| job_title | text, nullable | |
| organization_id | integer, nullable, FK, `ON DELETE SET NULL` | required on create and edit, can become empty when its organization is deleted |
| status | text | `lead`, `qualified` or `customer`, required |

### deals

A potential sale.

| Column | Type | Rules |
|---|---|---|
| name | text | required |
| organization_id | integer, nullable, FK, `ON DELETE SET NULL` | required on create and edit |
| contact_id | integer, nullable, FK, `ON DELETE SET NULL` | the main contact, required on create and edit |
| stage | text | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost` |
| value_cents | integer | [DM-5] required, from $0 to $1,000,000,000. Stored in cents, shown in US dollars |
| probability | integer | 0 to 100, filled in from the stage |
| close_date | date | required, the expected or actual close date |
| position | real | the card's place in its column, lower is higher up |

### activities

Something that happened, or needs to happen, with a contact or deal.

| Column | Type | Rules |
|---|---|---|
| type | text | `note`, `call`, `email` or `stage_change` |
| description | text | required |
| occurred_at | datetime | required, "when it happened" |
| contact_id | integer, nullable, FK | at least one of contact or deal, for user-made activities |
| deal_id | integer, nullable, FK | |
| follow_up_date | date, nullable | |
| follow_up_done | boolean | default false |
| from_stage, to_stage | text, nullable | only for `stage_change` entries |

`stage_change` entries are made by the backend only. They can't be created, edited or deleted through the activity form, and they always have a deal and no contact.

[DM-2] Foreign keys are switched on for every SQLite connection (`PRAGMA foreign_keys = ON`). Deleting activities along with a contact or deal is done in the delete endpoint, inside one transaction, because the rule depends on whether the activity is also on the other record.

## 3. Business rules

### Stages and probability

| Stage | Default probability | Open? |
|---|---|---|
| New | 10% | yes |
| Qualified | 25% | yes |
| Proposal | 50% | yes |
| Negotiation | 75% | yes |
| Won | 100% | no |
| Lost | 0% | no |

- [BR-1] A new deal takes its stage's probability.
- [BR-1] When the stage changes (form, drag or API), probability is reset to the new stage's default. In the form, the probability field updates when you pick a new stage, and you can then type over it. The form sends `probability_typed: true` when the probability was typed by hand, and only then does a stage change keep the sent value.
- [BR-1] A probability typed by hand is saved and kept until the stage changes.

### Moving to Won or Lost

[BR-2] When a deal's stage changes to Won or Lost, its close date becomes today, unless the close date is already earlier than today, in which case it's kept.

### Late deals

[BR-3] A deal is late when it's in an open stage and its close date is before today. A won or lost deal is never late. The API returns `is_late` on each deal, so the table, the card and the dashboard agree. Late deals get a Raspberry "Late" badge in the table and on the card, and the close date is shown in dark Raspberry.

### Stage-change entries

[BR-4] Every stage change, however it happens, adds an activity: type `stage_change`, on the deal, `occurred_at` now, description "Moved from Proposal to Negotiation". It shows in the deal's timeline, in its organization's timeline and in the dashboard's recent activity. Creating a deal doesn't add one.

### Pipeline order

[BR-5] Each card has a `position` number. Dropping a card between two others gives it the midpoint of their positions. Dropping at the top or bottom of a column gives it the first position minus 1 or the last position plus 1. If two neighbours get too close together (less than 0.000001 apart), the backend renumbers that column 1, 2, 3 and so on. [BR-6] A new deal added in a column goes to the top. [BR-7] A stage changed in the form puts the deal at the top of its new column.

[BR-8] The board's totals and the columns' totals update on the screen as soon as the card is dropped (an optimistic update), and roll back with an error message if the save fails.

### Deleting

[BR-10] Every delete asks first, in a dialog that names the record and says, with counts, what happens to linked records. For example: "Delete Acme Ltd? Its 4 contacts and 3 deals will be kept, with no organization." If the counts can't be loaded, the dialog still names the record and its kind, and the Delete button is disabled.

[BR-9] What each delete does:

| Deleting | Linked records |
|---|---|
| Organization | Its contacts and deals are kept, with no organization. Activities aren't affected. |
| Contact | Its deals are kept, with no main contact. Its activities are deleted, except those also on a deal: those stay, with the contact removed. |
| Deal | Its stage-change entries are deleted. Its other activities are deleted, except those also on a contact: those stay, with the deal removed. |
| Activity | Nothing else changes. |

The dialog's counts come from `GET /api/{type}/{id}/delete-impact`, so the dialog says exactly what the delete will do.

### Orphaned records

[BR-11] A contact with no organization, or a deal with no organization or main contact, shows "No organization" or "No main contact" in Raspberry in the table, on its page and on its card. [BR-12] On its next edit, that field is empty and required like any other, so it can't be saved until one is picked.

### Follow-ups

[BR-13] An activity with a follow-up date that isn't done is a follow-up. It's overdue if the date is before today and upcoming otherwise. Ticking it done (from the dashboard or the timeline) sets `follow_up_done`. Done follow-ups disappear from the dashboard and show as done in the timeline.

### Validation

[BR-14] The backend is the source of truth: Pydantic models check every create and update and return `422` with `{"errors": {field: message}}`. The frontend runs the same rules before sending (Zod schemas), so messages show straight away, next to each field, in plain words such as "Enter an email address, like name@company.com" or "Enter a value from $0 to $1,000,000,000". If the backend still refuses, its messages show next to the same fields.

Required fields:

- Organization: name. A website, if given, must be a valid web address.
- Contact: name, email (a valid address), organization and status.
- Deal: name, organization, main contact, stage, value, and close date. Probability is filled in from the stage.
- Activity: type, description, when it happened, and at least one contact or deal.

## 4. API

JSON over HTTP, all under `/api`. FastAPI serves its own docs at `/docs`. [API-10] Money goes over the API as `value` in dollars with two decimal places, and is turned into cents in the backend.

| Method and path | What it does |
|---|---|
| `GET /api/organizations` | [API-1] All organizations, with contact count, deal count and open pipeline value |
| `POST /api/organizations` | [API-1] Create |
| `GET /api/organizations/{id}` | [API-1] One organization, with its contacts, deals and combined timeline |
| `PUT /api/organizations/{id}` | [API-1] Update |
| `DELETE /api/organizations/{id}` | [API-1] Delete, following the rules above |
| `GET /api/contacts?status=lead` | [API-2] All contacts, with organization name, optional status filter |
| `POST`, `GET {id}`, `PUT {id}`, `DELETE {id}` on `/api/contacts` | [API-2] As above. `GET {id}` includes organization, deals and timeline |
| `GET /api/deals` | [API-3] All deals, with organization and contact names and `is_late` |
| `POST`, `GET {id}`, `PUT {id}`, `DELETE {id}` on `/api/deals` | [API-3] As above. `GET {id}` includes timeline. Create and update accept `probability_typed` (see BR-1) |
| `PATCH /api/deals/{id}/move` | [API-4] Body `{stage, before_id, after_id}`. Changes stage and place, applies the stage rules, returns the deal |
| `GET /api/{type}/{id}/delete-impact` | [API-5] The counts for the delete dialog |
| `POST /api/activities`, `PUT /api/activities/{id}`, `DELETE /api/activities/{id}` | [API-6] Activities. Refuses `stage_change` |
| `PATCH /api/activities/{id}/follow-up` | [API-7] Body `{done}` |
| `GET /api/dashboard` | [API-8] Every figure on the dashboard in one response (see section 5) |
| `GET /api/health` | [API-9] Used by the dev script and the tests to wait for the backend |

Searching and sorting happen in the browser. With a few hundred rows at most, that keeps them instant and the API simple.

## 5. Screens

The design is mockup 1, "Calm": `docs/mockups/1-calm/` (HTML and screenshots of the dashboard and pipeline). The real screens look like it. Mockups 2 and 3 were not chosen and are kept only for reference.

### Layout

- [UI-1] A left sidebar, 240px wide, on a Midnight `#073B4C` panel: the Accountable name with a small rounded crop of the illustration in `assets/accountable.jpg` at the top, then Dashboard, Organizations, Contacts, Deals and Pipeline, each with an icon (Lucide). The current page is shown with a Sea Green filled pill with Midnight text, not a side stripe.
- [UI-17] At the bottom of the sidebar, below the five sections, a "Dark mode" switch turns dark mode on and off. It shows a moon icon, the label "Dark mode" in both modes, and a small on/off switch: a Sea Mist knob on the left when off, Sea Green with the knob on the right when on. It's a switch (`role="switch"` with `aria-checked`), so a screen reader says "Dark mode, switch, on" or "off", and it works from the keyboard with a visible focus ring. The whole app changes at once, with no reload, and the choice is remembered (decision C11). Light mode is the default.
- [UI-1] The main area has the page background (`#F0F4F5` in light mode, `#04232E` in dark mode, see VD-2), a page title in Instrument Sans, and the page's main action button on the right of the title ("Add organization", "Add deal").
- [UI-1] Content sits in panels (white in light mode, black in dark mode) with 12px rounded corners and no outline. Panels are separated from the page by colour and, in light mode, a very soft shadow, never by a one-edge border or a rule across the top of the page.

### Tables (Organizations, Contacts, Deals)

Built with TanStack Table. Tables are how new organizations, deals, leads and customers are added.

- [UI-2] A search box above the table filters across the visible text columns as you type.
- [UI-2] Click a heading to sort, click again to reverse. An arrow shows the sort.
- [UI-2] Every matching row in one list, with no paging, scrolling inside the panel, with the heading row staying at the top. A count shows "32 deals".
- [UI-3] Each row has Edit and Delete icon buttons on the right. Clicking anywhere else on the row opens the record's page.
- [UI-3] Add and Edit open the form in a panel that slides in from the right (a drawer), so the table stays in view.
- [UI-2] An empty search shows "No deals match 'xyz'" with a button to clear the search.

[UI-4] Columns:

- **Organizations**: Name, Industry, Website, Contacts, Open deals, Open value.
- **Contacts**: Name, Organization, Job title, Email, Phone, Status. [UI-5] Above the table, a row of filter chips: All, Leads, Qualified, Customers, each with a count.
- **Deals**: Name, Organization, Main contact, Stage (coloured badge), Value, Probability, Close date (with the Late badge).

### Record pages

[UI-6] Two columns: details on the left (one panel, with Edit and Delete), linked records and the timeline on the right.

- **Organization**: details, a panel of its contacts, a panel of its deals, and one timeline of the activities on all of them, newest first. Each entry says which contact or deal it's on.
- **Contact**: details including a link to the organization, its deals, and its timeline with a "Log activity" button.
- **Deal**: details including stage, probability, value, expected revenue (value times probability), close date, links to the organization and main contact, and its timeline with a "Log activity" button.

### Timeline and the activity form

- [UI-7] Newest first. Each entry has an icon for its type (note, call, email, stage change), the description, when it happened, the linked contact or deal, and the follow-up date with a Done checkbox if there is one. Activities can be edited and deleted from the timeline.
- [UI-7] Stage-change entries are shown smaller, as a line such as "Moved from Proposal to Negotiation", with no edit or delete.
- [UI-8] The activity form has type (three buttons: Note, Call, Email), description, when (defaults to now), contact and deal (one is filled in from the page it was opened on; on a deal, the contact can be added too, and the activity then shows in both timelines), and an optional follow-up date.

### Pipeline

Built with dnd-kit.

- [UI-9] Six columns, New to Lost, side by side, scrolling sideways if the screen is narrow. Won and Lost are slightly narrower and set apart by a gap, as they're closed deals.
- [UI-9] Each column header has the stage name on its stage colour, the number of deals, the total value and the expected revenue.
- [UI-10] Above the board, a summary panel: open deals, total open value, total expected revenue (open stages only), the number of late deals, and a search box that narrows the cards shown.
- [UI-9] A card shows the deal name, organization, value and probability, then the close date on its own line with the Late badge if late. Clicking a card opens the deal.
- [UI-11] Columns are a light grey-blue (`#E5ECEE`) with white cards, or in dark mode Midnight `#073B4C` with black cards. The card being dragged tilts slightly and lifts with a shadow; in dark mode, where a shadow barely shows on black, it also turns a shade lighter (`#0B3140`). The place it will land shows as a Sea Green tinted space.
- [UI-11] Drag a card to any place in any column, including higher or lower in its own column. A placeholder shows where it will land, and the card stays where it was dropped.
- [UI-11] An "Add deal" button at the top of each column, Won and Lost included, opens the deal form with that stage already picked.
- [UI-12] Keyboard: a card can be picked up with Space and moved with the arrow keys (dnd-kit supports this).

### Dashboard

The landing page: how sales are going at a glance. [UI-13] All figures come from `GET /api/dashboard`. Charts are built with Recharts.

The page title has the date under it in Instrument Serif, with "Log activity" and "Add deal" buttons on the right.

Top row, four figure tiles: Open pipeline value (with open and late deal counts), Expected revenue, Revenue won in the last 12 months (with this month's amount), Deals won in the last 12 months (with the win rate: won out of won plus lost). The tiles count Won and Lost deals with a close date in the 12-month window up to today, so a close date edited into the future isn't counted. Numbers in JetBrains Mono.

Then three rows of two panels: the revenue line chart (wider) beside the won and lost bar chart; pipeline by stage beside the funnel; follow-ups beside recent activity.

- **Revenue won by month**: a line chart (Sea Green line, with a light fill under it) for the last 12 months, ending this month. A fixed window, with no date picker.
- **Deals won and lost by month**: a bar chart, one bar per month with won and lost stacked, Sea Green for won and Raspberry for lost, same 12 months.
- **Pipeline by stage**: a horizontal bar for each open stage in its stage colour. The pale part is the stage's value and the solid part its expected revenue, with both figures on the right.
- **Sales funnel**: the value reaching each stage, New to Won, as narrowing bars, with the share of value that made it to the next stage.
- **Follow-ups**: one list, overdue first (dated in Raspberry, "Overdue · 2 Dec") then upcoming in the next 14 days, each with a Done checkbox and a link to the contact or deal. The panel title shows how many of each.
- **Recent activity**: the latest 10 activities, including stage changes, each with a tinted icon for its type and a link.

[UI-14] Each chart has a plain title, a tooltip with exact figures in US dollars, and a short empty state if there's no data.

[UI-18] Charts follow the mode: the series keep their brand colours, while axis labels, grid lines and empty states take the mode's text, muted text and panel colours. Chart and money tooltips stay on a Midnight `#073B4C` panel in both modes, so they stand out from the black panels in dark mode: white text with Sea Mist titles in light mode, Sea Mist text with Sea Mist at 70% titles in dark mode. Dialogs, the drawer, form fields, field messages and error messages follow the mode too, and the backdrop behind dialogs and the drawer is Midnight at 32% in light mode and 60% in dark mode.

### Money, dates and numbers

- [UI-15] Money is always "$12,500" or, in tight spaces like cards and chart axes, "$12.5k". Both carry the dollar sign. [UI-16] Hovering a short figure shows the full one.
- [UI-15] Dates are shown as "9 Dec 2026". Times as "9 Dec 2026, 14:30".
- [UI-15] Probability is shown as "50%".

## 6. Visual design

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

[VD-4] Every colour is a token in one file (`frontend/src/shared/styles/tokens.css`), with the light values as the default and the dark values in one block that applies when dark mode is on. Components, charts and the stage and activity colours use the tokens, never their own colour values, so there are no dark mode overrides scattered through the code. Light mode looks exactly as it did before dark mode, apart from the toggle.

### Rules

- [VD-3] No gradients, except the light flat fill under the revenue line chart (in both modes).
- [VD-3] No one-edge borders on panels or cards, and no line across the top of the page.
- [VD-3] Rounded panels with no outline.
- [VD-3] Plain business labels: "Add deal", "Save", "Delete contact". No exclamation marks.

## 7. Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts. [SD-2] Made by `backend/app/seed/`. All dates are relative to the day it runs. It's random but with a fixed seed, so it's the same every time on the same day, which the tests depend on. No activity is dated later than the moment it runs.

- [SD-1] 15 organizations across at least six industries (software, manufacturing, healthcare, retail, logistics, professional services), with realistic made-up names and websites.
- [SD-1] 40 contacts: about 15 leads, 10 qualified, 15 customers, each at one of the organizations.
- [SD-1] 43 deals: 18 open (3 to 5 at each open stage, at least 3 of them late) and 25 closed (about 17 Won and 8 Lost), with close dates spread over the past 12 months so every month has at least one. That gives the won and lost chart and the revenue chart real shape. Values from $2,000 to $120,000.
- [SD-1] 80 activities over the past 12 months, a mix of notes, calls and emails, some on a contact only, some on a deal only, some on both. About 8 with follow-ups due in the next two weeks and 4 overdue.
- [SD-1] Stage-change entries for every deal that has moved past New, in a believable order, so the funnel and timelines look real.

[SD-3] The seed runs on its own when the database file doesn't exist, and `npm run seed` empties the tables and fills them again with the sample data, without deleting the file, so it works while the app is running.

## 8. Project layout and commands

```
package.json            npm workspaces (frontend), root scripts
pyproject.toml, uv.lock Python project for the backend
backend/app/            FastAPI app, grouped by feature
  main.py               app, routers, health, seed on first start
  core/                 config, database engine, tables, clock, errors
  organizations/        routes, schemas, service (one folder per feature,
  contacts/, deals/,     each with its own routes, schemas and queries;
  activities/            deals/ also has rules.py and positions.py)
  dashboard/            route and figures
  seed/                 sample data
backend/tests/          pytest
frontend/src/           React app, grouped by feature
  app/                  start-up, routes, providers
  shared/               API client, layout, UI parts, DataTable, lib/ (money, dates, stages), styles (colour tokens for both modes), theme (the mode toggle)
  features/             organizations, contacts, deals, activities, pipeline, dashboard:
                        each with its pages, form, Zod schema, and API types and hooks
e2e/                    Playwright tests
docs/                   spec, tech stack, status, review policy, mockups
docs/changes/<branch>/  one folder per change: its intent.md and plan.md
```

`shared/` holds only what two or more features use, and never imports from a feature. The only SQLite-specific code is in `backend/app/core/db.py`, so moving to Postgres later touches one file.

Frontend libraries: React Router (pages), TanStack Query (loading and saving data), TanStack Table (tables), dnd-kit (pipeline), Recharts (charts), React Hook Form with Zod (forms), Lucide (icons), `@fontsource` packages (fonts). Backend: FastAPI, SQLAlchemy Core, Pydantic, Uvicorn.

[CMD-2] Commands, the same on Mac, Linux and Windows:

- [CMD-1] `npm run dev` runs `uv run` for the backend on port 8000 and Vite on port 5173 together (with `concurrently`). Vite forwards `/api` to the backend. Open `http://localhost:5173`.
- [CMD-1] `npm test` runs pytest, then Vitest, then Playwright, and fails if any fail or if unit test coverage of the backend or the frontend is below 80%. It uses its own ports (8001, 5174) and database, so it can run beside `npm run dev`.
- [CMD-1] `npm run check` runs every check and fails if any fails: Prettier, ESLint (recommended TypeScript, React Hooks and accessibility rules) and `tsc` for the frontend; a check that no colour value appears in `frontend/src` outside `tokens.css` (`scripts/check-colours.mjs`, see VD-4); `ruff format`, `ruff check` and `ty` for the backend; a cyclomatic complexity of at most 15 per function (ESLint `complexity`, ruff `C901`); gitleaks across the files and git history, allowing the git-ignored `.env`; then `npm test`. `npm run check:quick` runs the same without the end-to-end tests.
- [CMD-1] `npm run format` fixes the formatting (Prettier for the frontend, `ruff format` for the backend).
- [CMD-1] `npm run seed` resets the database to the sample data.

[CMD-3] `docs/STATUS.md` has the setup steps (install Node and uv, `npm install`, `npm run dev`).

## 9. Testing

- [TS-1] **Backend (pytest)**: every rule in section 3, with a fresh temporary database per test. Probability on stage change, Won and Lost close dates, `is_late`, stage-change entries, card positions and renumbering, each delete rule including activities on both a contact and a deal, validation messages, the dashboard figures against hand-counted data, and the seed counts.
- [TS-1] **Frontend (Vitest)**: money and date formatting, the Zod form rules, the optimistic total update on the board, and the funnel and chart data shaping. Every page is also rendered with a fake API (`frontend/src/test/app.tsx`) to check what it shows and what it sends when adding, editing, deleting, logging activities, ticking follow-ups and moving cards. The mode toggle is checked to switch the mode, save the choice and start from a saved choice.
- [TS-1] **End to end (Playwright, installed Chrome)**: starts the backend on its own test database and the frontend, seeds, then walks through each acceptance criterion: land on the dashboard; add, search, sort, edit and delete each record type and see it survive a reload; a refused save with field messages; the delete dialog's wording and result; the contact status filter; drag a card to another column and within a column, reload, and check the stage, probability, place and totals; move a deal to Won; log an activity on a deal naming a contact and see it in both timelines and on the organization's page; mark a follow-up done; switch to dark mode, reload and find it still dark, then switch back; and no console errors on any page, in either mode.

Criterion 8 (a person using it end to end in a real browser and checking each screen by eye) is done by hand, and noted in `docs/STATUS.md`.

## 10. Acceptance criteria

What the product must do, and what proves it.

| Criterion | Covered by |
|---|---|
| [CRIT-1] Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen. | Sections 7, 8; e2e start-up test |
| [CRIT-2] Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Saving with a required field missing or invalid is refused, with a message by the field. Deleting asks first, says what happens to linked records, and does what it said. The reset command brings back the sample data. | Sections 3, 4, 5; backend and e2e tests |
| [CRIT-3] Contacts can be filtered by status, and each record's page shows the records it's linked to. An organization's page shows the activities of its contacts and deals in one timeline. | Section 5; e2e |
| [CRIT-4] Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out. A deal moved to Won gets 100% and a close date of today (unless already past), and stops being late. | Sections 3, 5; backend, Vitest and e2e |
| [CRIT-5] An activity or follow-up logged on a contact or deal appears in its timeline, newest first (in both, if it names both), and so does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done. | Sections 3, 5; backend and e2e |
| [CRIT-6] The dashboard's figures match the data, its monthly charts cover the last 12 months, and they reflect a deal marked won or a new follow-up. | Sections 3, 5; backend and e2e |
| [CRIT-7] Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually striking, with a line chart, a bar chart and a visual of the pipeline. | Section 6; checked by eye |
| [CRIT-8] Someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough. | Section 9, by hand |
| [CRIT-9] A toggle in the sidebar switches every page between light and dark mode, and the choice is still there after a reload. Light mode is the default and looks as it did before. In dark mode, text meets the same contrast rules as light mode, and charts, dialogs and messages follow the mode. Screenshots of the dashboard and the pipeline in both modes are in `docs/changes/dark-mode/`. | Sections 5, 6; Vitest, e2e and checked by eye |
