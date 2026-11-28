# Wireframes and user flows (Gantt 2.4)

Low-fidelity wireframes of the main screens of PolicyNest. They follow the screens of the team's existing app (Dashboard, My Desk, Renewals, Family Groups, Commission) and add the capstone screens (Leads, Import). Menu items marked * are capstone additions. All names and amounts are placeholders, never register data.

Sources are HTML in `docs/design/src/` (`wf-*.html` with `wireframe.css`); `node docs/design/src/render.js` regenerates the PNGs.

## User flows

![User flows](design/user-flows.png)

## Screens

| ID | Screen | Route | Roles |
|---|---|---|---|
| W1 | [Staff login](design/wf-01-login.png) | `/admin/login` | all staff |
| W2 | [Dashboard overview](design/wf-02-dashboard.png) | `/admin` | owner, manager |
| W3 | [My Desk](design/wf-03-mydesk.png) | `/admin/renewal-desk` | renewal employee (also owner, manager) |
| W4 | [Renewals with quotations](design/wf-04-renewals.png) | `/admin/renewals` | owner, manager, renewal employee |
| W5 | [Family group detail](design/wf-05-group.png) | `/admin/groups` | owner, manager, collection employee |
| W6 | [Commission and contests](design/wf-06-commission.png) | `/admin/commission` | owner, manager |
| W7 | [Leads](design/wf-07-leads.png) * | `/admin/leads` | owner, manager |
| W8 | [Import Excel](design/wf-08-import.png) * | `/admin/import` | owner, manager |

### W1 Staff login
![W1](design/wf-01-login.png)
### W2 Dashboard overview
![W2](design/wf-02-dashboard.png)
### W3 My Desk
![W3](design/wf-03-mydesk.png)
### W4 Renewals
![W4](design/wf-04-renewals.png)
### W5 Family group
![W5](design/wf-05-group.png)
### W6 Commission
![W6](design/wf-06-commission.png)
### W7 Leads
![W7](design/wf-07-leads.png)
### W8 Import Excel
![W8](design/wf-08-import.png)

## Design system

The app keeps its Tailwind setup and navy brand colour (`#1a2d70`), Inter font and toast notifications. Changes for the capstone:

* One formatting helper for Australia: AUD, DD/MM/YYYY, +61 phone display, Australia/Sydney times.
* Product line chips use Australian lines (health, car, motorcycle, commercial vehicle, PA, life, home, SME).
* Urgency colours on renewal cards (red under 7 days, orange 7 to 15, green later, grey expired) always paired with a text badge (“2d left”), so colour is never the only signal.

## Accessibility (WCAG 2.2 AA targets)

Visible labels and focus ring on every field, errors announced to screen readers, text contrast at least 4.5:1, a heading on every card, charts with a text summary, and touch targets at least 24 px.
