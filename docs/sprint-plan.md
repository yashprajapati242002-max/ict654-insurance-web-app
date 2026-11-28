# Sprint plan and delivery by week

Week 1 starts Monday 9 November 2026 (weeks run Monday to Sunday). Sprints are two weeks long, as in the Gantt chart. Each task ID matches the Gantt chart and the Trello card, and starts the commit message that delivered it.

| Week | Dates | Sprint |
|---|---|---|
| 5 | Mon 7 Dec to Sun 13 Dec 2026 | Sprint 1 · Design & foundation |
| 6 | Mon 14 Dec to Sun 20 Dec 2026 | Sprint 1 · Design & foundation |
| 7 | Mon 21 Dec to Sun 27 Dec 2026 | Sprint 2 · Core data platform (Christmas, planned lighter) |
| 8 | Mon 28 Dec 2026 to Sun 3 Jan 2027 | Sprint 2 · Core data platform |
| 9 | Mon 4 Jan to Sun 10 Jan 2027 | Sprint 3 · Leads, security & quality |
| 10 | Mon 11 Jan to Sun 17 Jan 2027 | Sprint 3 · Leads, security & quality |
| 11 | Mon 18 Jan to Sun 24 Jan 2027 | Sprint 4 · UAT & Expo |
| 12 | Mon 25 Jan to Sun 31 Jan 2027 | Sprint 4 · UAT & Expo (Expo Thu 28 Jan) |
| 13 | Mon 1 Feb to Sun 7 Feb 2027 | Sprint 5 · Final submission |

## Sprint 1 · Weeks 5 to 6 (7 to 20 December 2026): login, roles, customers and insurers

| Task | Delivered |
|---|---|
| 2.3 | Architecture and database schema (`docs/architecture.md`), Mongoose models for users, families, customers, insurers, products and the audit log |
| 2.5 | Data-quality rules: insurer and product name matching (Jaro-Winkler), +61 phone cleaning, Australian date parsing; unit tests |
| 2.6 | JWT login with admin and staff roles, lockout, staff accounts; customers, families, insurers and products API; React app shell, login, customers, insurers and staff screens |
| 2.7 | Security baseline (Helmet, CORS, rate limits, secrets in `.env`) and GitHub Actions CI |

Demo at the end of the sprint: log in as admin and staff, add a customer with two phone numbers in one cell, see them cleaned to +61, browse insurers and their spelling variants.

## Sprint 2 · Weeks 7 to 8 (21 December 2026 to 3 January 2027): import, policies and renewals

| Task | Delivered |
|---|---|
| 3.1 | Multi-sheet Excel import by column heading, preview, error report as CSV, safe re-import |
| 3.2 | Cleaning pipeline in the import: month-first dates, month names, values in the wrong column, remarks (DONE, OLD ENTRY, DOUBLE ENTRY, CANCEL) |
| 3.3 | Near-duplicate customers within a family, merge that keeps both histories |
| 3.4 | Policies and the renewal pipeline: statuses, history, staff assignment, reminders 30, 14 and 7 days before due |

Demo: import the fake dataset (5 sheets, about 5,200 rows) into 2,558 policies for 2,205 customers in 996 families, open the error report, work a renewal from upcoming to renewed.

## Sprint 3 · Weeks 9 to 10 (4 to 17 January 2027): leads and dashboards

| Task | Delivered |
|---|---|
| 4.1 | Lead engine: unowned renewals due within 45 days, lapsed or un-actioned policies, family cover gaps, family upsell |
| 4.2 | Explainable lead scoring (no age, gender, postcode or name) and a fairness check |
| 4.3 | Dashboards: renewal funnel, renewals by month, premium by insurer and product line, staff workload, filters |
| 4.4 | Leads workspace: filters, assignment, call outcomes (a lead cannot close without one) |
| 4.5 | Marketing consent records, one-step unsubscribe, consent required before a sale is recorded |
| 5.1 | Audit log screen for admins; every route checked for the right role |
| 5.2 | Automated tests: Jest + Supertest for the API, Vitest + React Testing Library for the UI, run in CI |

## Sprint 4 onwards · Weeks 11 to 13 (18 January to 7 February 2027)

UAT with the client on fake data (5.7), defect fixes (5.8), staging deployment (5.3, see `docs/deployment.md`), accessibility and security reviews (5.4, 5.5), Expo demo on Thursday 28 January 2027 (6.2), final report and code submission by Sunday 7 February 2027 (6.3, 6.4).
