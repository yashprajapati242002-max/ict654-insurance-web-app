# API reference

All routes are under `/api`. Everything except `/api/health`, `/api/auth/login` and `POST /api/contact` needs a login (the `pn_token` cookie, or `Authorization: Bearer <token>`).

Responses are `{ "success": true, "data": ... }`. Errors are `{ "success": false, "message": "...", "error": "..." }` with a 4xx or 5xx status.

**Roles:** `owner`, `manager`, `renewal_employee`, `collection_employee`, `claim_employee`. "Managers" below means owner and manager.

| Method and path | Who | What |
|---|---|---|
| `POST /auth/login` `{ email, password }` | anyone | Log in, sets the httpOnly cookie. 401 wrong details, 423 locked |
| `POST /auth/logout` · `GET /auth/me` · `PUT /auth/change-password` | logged in | Session and own password |
| `GET /staff/team` | logged in | Active team members, for assigning work |
| `GET/POST /staff` · `PUT /staff/:id` · `PUT /staff/:id/reset-password` · `DELETE /staff/:id` | owner | Staff accounts, roles, deactivate, unlock |
| `GET /customers?search=&groupCode=&flag=&page=` | logged in | Search by name, phone, email or group code |
| `GET /customers/:id` | logged in | Customer with policies and the rest of the group (audited) |
| `POST /customers` · `PUT /customers/:id` | managers, renewal staff | `name`, `phone`, `email`, `groupCode`, `address`, `notes`… |
| `DELETE /customers/:id` | managers | Deletes the customer and their policies |
| `GET /customers/cross-sell` | managers | Health without motor, motor without health, no life cover, single policy |
| `GET /customers/duplicates` · `POST /customers/:id/merge { into }` | logged in · editors | Near-duplicates in a group, merge |
| `GET /policies?search=&type=&company=&status=&renewalDays=` · `GET /policies/:id` | logged in | Policies |
| `POST /policies` · `PUT /policies/:id` (optional `pdf`) · `DELETE` (managers) | logged in | Policy records; Medibank, NRMA and QBE policies create commission entries |
| `GET /policies/renewals?tab=urgent\|soon\|upcoming\|later\|expired\|twoday&dept=&search=` | logged in | Renewal tabs: 7, 15, 30, 90 days, expired in the last 90 days |
| `GET /policies/renewal-stats` | logged in | Counts per tab, premium at risk, by department |
| `PATCH /policies/:id/renewal-status { renewalStatus, renewalNote, assignToMe }` | logged in | `pending`, `called`, `quote_sent`, `follow_up`, `not_interested`; history kept |
| `PATCH /policies/:id/renew` · `POST /policies/:id/renew-new { policyNumber, premium, … }` | logged in | Mark renewed, or renew into a new policy record |
| `POST /policies/:id/remind` | logged in | Record an email reminder (staff send it from their own mail app) |
| `POST /policies/:id/documents` · `DELETE /policies/:id/documents/:docId` | logged in | Policy documents (stored in MongoDB, served at `/files/:id`) |
| `GET/POST /policies/:id/quotations` · `PUT/DELETE …/:quoteId` | logged in | Renewal quotations from several insurers |
| `POST /policies/import-excel` | managers | Quick import from the renewals screen |
| `GET /groups` · `GET /groups/stats` · `GET/PUT/DELETE /groups/:code` · `PATCH /groups/:code/reassign` | logged in | Family / business groups |
| `GET/POST /groups/:code/documents` · `GET /groups/docs` | logged in | Group documents |
| `GET/POST /claims` · `PUT /claims/:id` · `DELETE` (managers) | managers, claim staff | Claims and their notes |
| `GET/POST /collections` · `GET /collections/summary` · `PUT/DELETE` | managers, collection staff | Payments (card, bank transfer, BPAY, direct debit, cash, cheque) |
| `GET/POST /commissions` · `GET /commissions/stats` · `PUT/DELETE` | managers | Commission tracking |
| `GET/POST /contests` · `PUT/DELETE /contests/:id` | managers | Sales contests |
| `GET/POST /reminders` · `PUT/DELETE /reminders/:id` | logged in | Personal call-back reminders |
| `GET/POST /escalations` · `GET /escalations/count` · `PUT /escalations/:id` | logged in | Escalations to a manager |
| `GET /daily-logs/today` · `PATCH /daily-logs/calls` · `POST /daily-logs/activity` · `GET /daily-logs/team` | logged in | Staff daily work log |
| `POST /contact` | anyone (rate limited) | Enquiry from an outside form, with optional marketing consent |
| `GET /contact` · `PUT /contact/:id` | managers | Enquiries |
| `POST /imports/preview` (multipart `file`) | managers | Parse only: summary, issues, sample |
| `POST /imports` · `GET /imports` · `GET /imports/:id` · `GET /imports/:id/issues.csv` | managers | Import and history |
| `GET /insurers?line=` · `POST/PATCH` · `POST /insurers/:id/aliases` | read: logged in · change: managers | Insurers |
| `GET /products?line=` · `POST/PATCH` | read: logged in · change: managers | Products |
| `POST /leads/generate` · `GET /leads?status=open&rule=&mine=&minScore=` · `GET/PATCH /leads/:id` · `GET /leads/fairness` | logged in | Lead engine |
| `GET /consents/customer/:id` · `POST /consents` · `POST /consents/unsubscribe` | logged in | Marketing consent |
| `GET /dashboard/stats` | managers | Dashboard figures |
| `GET /audit?entity=&entityId=&action=&user=` | managers | Audit log |
