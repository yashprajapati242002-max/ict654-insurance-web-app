# Screen designs and user flows (Gantt 2.4)

High-fidelity design prototypes of the main PolicyNest screens, in the PolicyNest design system and Australian formats (AUD, +61 phones, Australian insurers), filled with the fake register only. They set the target look for the build; the Leads (W7) and Import (W8) prototype source is in [`design/screens/`](design/screens/). Every name, phone number and amount is fake.

The [build so far](#build-so-far-29-november-2026) section at the end shows the running PolicyNest build for comparison.

## User flows

![User flows](design/user-flows.png)

## Screens

| ID | Screen | Route | Roles |
|---|---|---|---|
| W1 | [Staff login](design/wf-01-login.png) | `/admin/login` | all staff |
| W2 | [Dashboard overview](design/wf-02-dashboard.png) | `/admin` | owner, manager |
| W3 | [My Desk](design/wf-03-mydesk.png) | `/admin/renewal-desk` | renewal employee (also owner, manager) |
| W4 | [Renewals](design/wf-04-renewals.png) and [quotations](design/wf-04b-quotations.png) | `/admin/renewals` | owner, manager, renewal employee |
| W5 | [Family group detail](design/wf-05-group.png) | `/admin/groups` | owner, manager, collection employee |
| W6 | [Commission and contests](design/wf-06-commission.png) (future work) | `/admin/commission` | owner, manager |
| W7 | [Leads](design/wf-07-leads.png) (new) | `/admin/leads` | owner, manager |
| W8 | [Import Excel](design/wf-08-import.png) (new) | `/admin/import` | owner, manager |

### W1 Staff login
![W1](design/wf-01-login.png)

* No demo credentials on the page. Repeated failed logins lock the account for a short time.

### W2 Dashboard overview
![W2](design/wf-02-dashboard.png)

* Owner and manager only. Totals, portfolio by department, top insurers, upcoming renewals and quick actions.

### W3 My Desk
![W3](design/wf-03-mydesk.png)

* The renewal employee's home: calls today, activity log, reminders and tasks forwarded to the manager.

### W4 Renewals and quotations
![W4](design/wf-04-renewals.png)
![W4b](design/wf-04b-quotations.png)

* Urgency tabs (urgent under 7 days, soon 7 to 15, upcoming 15 to 30, later, expired). Each card has call, WhatsApp, email, remind, escalate and quotes.
* Colour is always paired with a text badge ("3d left"), so colour is never the only signal.
* Quotations compare insurers for one renewal; "Use" fills the renewal form.

### W5 Family group detail
![W5](design/wf-05-group.png)

* A group code is a family. The panel shows every member's policies with filters by line of business, plus group documents.

### W6 Commission and contests
![W6](design/wf-06-commission.png)

* Design only: commission tracking is outside the frozen scope (R6) and is kept as future work. One card per partner insurer with pending and paid totals, filters and an entries table.

### W7 Leads (new)
![W7](design/wf-07-leads.png)

* Lead sources: family cover gaps, single-policy customers, renewals with no owner and website enquiries.
* Leads become records with a status and an owner, sorted by score.
* The consent column shows the latest phone, SMS or email consent (Spam Act 2003, Do Not Call Register). Without consent, the work panel asks to record it or mark "Do not contact".
* Every score is explained factor by factor ("Why 72?") and never uses age, gender, postcode, name or cultural background.

### W8 Import Excel (new)
![W8](design/wf-08-import.png)

* The file is read in memory and never stored.
* A preview before anything is saved, sheets read by column heading, unknown insurer and product spellings listed for mapping, and an error report with sheet, row and column that downloads as CSV.

## Design system

The PolicyNest design system: navy brand colour (`#1a2d70`) with sky blue (`#3b9bd5`) gradients, Poppins headings and Inter body text, rounded white cards, emoji menu icons and toast notifications. It also sets:

* One formatting helper for Australia: AUD, DD/MM/YYYY, +61 phone display, Australia/Sydney times.
* Product line chips use Australian lines (health, car, motorcycle, commercial vehicle, PA, life, home, SME).
* Urgency colours on renewal cards (red under 7 days, orange 7 to 15, green later, grey expired) always paired with a text badge (“2d left”), so colour is never the only signal.

## Accessibility (WCAG 2.2 AA targets)

Visible labels and focus ring on every field, errors announced to screen readers, text contrast at least 4.5:1, a heading on every card, charts with a text summary, and touch targets at least 24 px.

## Build so far (29 November 2026)

Screenshots of the running PolicyNest build in this repository, on the fake register (2,526 renewals imported). The build is functionally ahead of the plan; its visual style is restyled to the design system above during Sprint 1 (risk R15).

![Build: dashboard](design/build-dashboard.png)
![Build: renewals](design/build-renewals.png)
![Build: import](design/build-import.png)
![Build: leads](design/build-leads.png)
