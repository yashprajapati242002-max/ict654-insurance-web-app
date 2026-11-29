# PolicyNest

ICT654 IT Capstone Project (SISTC).

PolicyNest is a web application for a third-party insurance intermediary that places customers with several Australian insurers. It replaces scattered Excel renewal records with one shared system, so customer and policy knowledge no longer depends on individual staff, and it finds new business (leads) in the intermediary's own data.

## Team

| Name | Role |
|---|---|
| Yash Natvarbhai Prajapati | Group leader, project manager, backend |
| Mohammed Ashraf Ali | Frontend and UX |
| Abdul Sami Md | Data, import and testing |

## What it does

| Area | Features |
|---|---|
| Public website | Home, product pages for each department, about us, contact form with marketing consent |
| Login and roles | JWT login in an httpOnly cookie, five roles (owner, manager, renewal, collection and claim staff), lockout after 5 failed attempts, staff account management |
| Customers and groups | Customers grouped by the register's group code, cleaned names and +61 phone numbers, search, group documents, near-duplicate detection and merge |
| Insurers and products | 28 Australian insurers with the spelling variants found in the register, 26 products in 5 lines, admin-editable |
| Excel import | All sheets read by column heading, preview before saving, error report (CSV) with sheet and row, safe to re-import |
| Policies and renewals | Renewal tabs (7, 15, 30 and 90 days, expired), My Desk for each staff member, call status and history, quotations from several insurers, renew into a new policy, call and email links, daily work log, reminders and escalations |
| Claims, collections, commission | Claim tracking, premium payments (card, bank transfer, BPAY, direct debit), automatic commission entries for Medibank, NRMA and QBE, insurer contests |
| Leads | Four rules (unowned renewal, cover gap, lapsed policy, family upsell), explainable scores, fairness check, call outcomes, consent checks |
| Compliance | Marketing consent records and one-step unsubscribe (Spam Act 2003), audit log of every view and change (APPs) |
| Dashboard | Policies by department, renewals due, premium at risk, claims and collections, staff progress, cross-sell segments |

## Stack

- **Frontend:** React 19 + Vite + Tailwind CSS 3, React Router, Recharts, Axios (`client/`)
- **Backend:** Node.js 22 + Express 5, Mongoose (`server/`)
- **Database:** MongoDB (local, Atlas for staging, in-memory or a CI service for tests)
- **Tests:** Jest + Supertest (API), Vitest + React Testing Library (UI), GitHub Actions CI

## Run it locally

You need Node.js 20+ and MongoDB running locally (or a MongoDB Atlas connection string).

**No MongoDB installed?** Use `npm run dev:nodb` in `server/` instead of `npm run dev`. It downloads and starts a private local MongoDB (data kept in `server/.devdb`), seeds the demo logins on the first run, and starts the API. Add `-- --excel "<path to ALL_DEPT_FAKE_AU.xlsx>"` to import the fake data.

```bash
# 1. API
cd server
cp .env.example .env          # then set JWT_SECRET to a long random string
npm install
npm run seed                  # demo logins + insurers and products
npm run seed -- --excel /path/to/ALL_DEPT_FAKE_AU.xlsx   # optional: load the FAKE dataset
npm run dev                   # http://localhost:4000

# 2. Web app (second terminal)
cd client
npm install
npm run dev                   # http://localhost:5173 (proxies /api to the server)
```

Demo logins created by the seed (development only, change them in `.env`):

| Role | Email | Password |
|---|---|---|
| Owner (admin) | PolicyNest, `admin@policynest.test` | `ChangeMe!2026` |
| Manager | Yash Natvarbhai Prajapati, `yash@policynest.test` | `Staff!2026` |
| Renewal staff | Mohammed Ashraf Ali, `mohammed@policynest.test` | `Staff!2026` |
| Renewal staff | Abdul Sami Md, `abdulsami@policynest.test` | `Staff!2026` |

Each staff account is linked to names used in the register's GIVEN TO column, so imported renewals are assigned to them automatically. Use `npm run dev:nodb -- --reset` to start again with a clean database. In Windows PowerShell, npm drops flags after `--`, so run `node scripts/dev-memory.js --reset --excel "<path to the xlsx>"` from `server/` instead.

You can also import the workbook from the app: log in as the owner or manager, open **Excel Import**, choose the file, press **Preview**, then **Import**. After importing, open **Leads** and press **Find new leads**.

## Tests

```bash
cd server && npm test        # unit + API integration tests (uses mongodb-memory-server, or MONGODB_TEST_URI)
cd server && npm run test:unit   # unit tests only, no database needed
cd client && npm test        # UI tests
```

CI runs all of these on every pull request, plus `npm audit` and a check that no spreadsheet or `.env` file is committed.

## Repository layout

| Folder | Contents |
|---|---|
| `client/` | React frontend (`src/pages/public`, `src/pages/admin`, `src/components`, `src/utils` for the API client and en-AU formatting) |
| `server/` | Express API: `src/models`, `src/routes`, `src/services` (import, matching, duplicates, leads, scoring, commissions, expiry), `tests/` |
| `data/` | **Fake** Australian development data only |
| `docs/` | Architecture and schema, sprint plan, API reference, testing and deployment notes |

## Data and privacy rules

- The client's original spreadsheet is **never** committed to this repository. Excel and CSV files are blocked by `.gitignore` and by CI.
- Development and testing use only the fake Australian dataset generated from the original. Test workbooks are built in memory by the tests.
- Never paste real customer names, phone numbers, number plates or premiums into code, issues, commits or screenshots.
- Leads are shown to staff only. PolicyNest never sends messages or calls anyone by itself: call, WhatsApp and email buttons open the staff member's own phone or mail app.

## Workflow

- Tasks are tracked on our Trello board; card numbers match the Gantt chart IDs (e.g. `2.3`).
- Scrum in two-week sprints (see `docs/sprint-plan.md`).
- Work on a branch named after the task (e.g. `2.3-database-schema`) and open a pull request into `main`.
- Commit messages start with the task ID, e.g. `2.3: add policy model`.
