# Wireframes and user flows (Gantt 2.4)

Low-fidelity wireframes for the main screens, drawn in greys so the discussion stays on layout and content, not colour. Each one has numbered annotations that explain the design decision and the backlog rule behind it. They match the routes in `client/src/App.jsx`; where a wireframe proposes something not yet built, the annotation says so.

Sources are plain HTML in `docs/design/src/` (`wf-*.html` with `wireframe.css`); run `node docs/design/src/render.js` to regenerate the PNGs.

## User flows

![User flows](design/user-flows.png)

## Screens

| ID | Screen | Route | Who |
|---|---|---|---|
| W1 | [Login](design/wf-01-login.png) | `/login` | everyone |
| W2 | [Dashboard](design/wf-02-dashboard.png) | `/` | staff, admin |
| W3 | [Renewals pipeline with update panel](design/wf-03-renewals.png) | `/renewals` | staff, admin |
| W4 | [Leads workspace](design/wf-04-leads.png) | `/leads` | staff, admin |
| W5 | [Customer record](design/wf-05-customer.png) | `/customers/:id` | staff, admin |
| W6 | [Import Excel](design/wf-06-import.png) | `/import` | admin |
| W7 | [Renewals on a phone](design/wf-07-mobile.png) | `/renewals` at 390 px | staff |

### W1 Login
![W1](design/wf-01-login.png)
### W2 Dashboard
![W2](design/wf-02-dashboard.png)
### W3 Renewals
![W3](design/wf-03-renewals.png)
### W4 Leads
![W4](design/wf-04-leads.png)
### W5 Customer record
![W5](design/wf-05-customer.png)
### W6 Import Excel
![W6](design/wf-06-import.png)
### W7 Mobile
![W7](design/wf-07-mobile.png)

## Design system

The wireframes become the built screens through one small set of Tailwind tokens and components in `client/src/index.css`.

| Token or component | Value | Use |
|---|---|---|
| Brand colours | teal `brand-600 #0d9488`, `brand-700 #0f766e`, `brand-900 #134e4a` | sidebar, primary buttons, focus ring |
| Neutrals | Tailwind slate | text, borders, page background `slate-50` |
| Font | Inter, then system sans-serif | all text |
| `.btn-primary` / `.btn-secondary` / `.btn-danger` | one primary action per screen; danger only for deactivate | |
| `.input`, `.label`, `Field` | label above every field, hint below | forms |
| `.card`, `StatCard`, `PageHeader`, `Badge` | shared components in `components/ui.jsx` | layout |
| `.table` | uppercase small headers, row hover | every list |
| Formatting | `formatAUD`, `formatDate` (DD/MM/YYYY), `formatPhone` (+61) | every number, date and phone |

## Accessibility (WCAG 2.2 AA targets)

* Skip-to-content link, one `h1` per page, headings on every card, landmark `nav` and `main`.
* Labels tied to inputs; errors use `role="alert"`; visible focus ring (`brand-600`).
* Text contrast at least 4.5:1 (slate-800 on white, white on brand-900).
* Charts have headings and a table of the same numbers.
* Sidebar collapses to a Menu button with `aria-expanded` below 768 px.
