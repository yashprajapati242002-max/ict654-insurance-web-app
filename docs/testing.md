# Testing (Gantt 5.2)

| Suite | Tool | Where | Needs a database |
|---|---|---|---|
| Unit: phone, dates, similarity, insurer/product matching, importer, duplicates, scoring, lead rules, fairness | Jest | `server/tests/unit` | No |
| API integration: auth and lockout, staff roles, customers, policies and renewal tabs, renewing, commissions, claims, collections, imports, duplicates, leads, consent, enquiries, dashboard, audit | Jest + Supertest | `server/tests/integration` | Yes: mongodb-memory-server locally, a MongoDB 8 service in CI (`MONGODB_TEST_URI`) |
| UI: en-AU formatting and phone links, login page, public website (Australian content and team) | Vitest + React Testing Library | `client/tests` | No |

Test spreadsheets are built in memory by `server/tests/helpers/workbook.js`, copying the layout and the mistakes of the real register, so no spreadsheet is ever committed.

Run `npm run test:coverage` in `server/` for a coverage report (target: 70% of the core API, backlog B18).

## Results on the fake dataset (importer, no database)

| Measure | Result |
|---|---|
| Rows read across 5 sheets | 5,200 |
| Department-sheet rows merged into the master sheet | 2,639 |
| Policies / customers / families | 2,558 / 2,205 / 996 |
| Insurer names matched | 5,187 of 5,197 (341 from misspellings), 10 blank, 0 unknown |
| Product labels matched | 5,192 of 5,197 |
| Phone numbers valid | 5,996 (18 fixed by adding the missing 0), 111 flagged invalid |
| Rows not imported | 3 (no policy holder), each in the error report |
