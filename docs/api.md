# API reference

All routes are under `/api`. Everything except `/api/health` and `/api/auth/login` needs a login (the `pn_token` cookie, or `Authorization: Bearer <token>`). Errors come back as `{ "error": "message" }`.

| Method and path | Who | What |
|---|---|---|
| `POST /auth/login` `{ email, password }` | anyone | Log in, sets the httpOnly cookie. 401 wrong details, 423 locked |
| `POST /auth/logout` | anyone | Clear the cookie |
| `GET /auth/me` | staff | Current user |
| `POST /auth/change-password` | staff | `{ currentPassword, newPassword }` |
| `GET /users` · `POST /users` · `PATCH /users/:id` | list: staff · change: admin | Staff accounts (`role`, `active`, `registerAliases`, `password`, `unlock`) |
| `GET/POST /families` · `GET/PATCH /families/:id` · `DELETE` (admin) | staff | Family groups |
| `GET /customers?q=&family=&flag=&page=` | staff | Search by name, phone or referrer |
| `GET /customers/:id` | staff | Customer, relatives, policies, renewals (audited) |
| `POST /customers` · `PATCH /customers/:id` · `DELETE` (admin, deactivates) | staff | `fullName`, `familyCode`, `phones[]`, `email`, `notes`… |
| `GET /customers/duplicates` · `POST /customers/:id/merge { into }` | staff | Near-duplicates in a family, merge |
| `GET /insurers?line=` · `POST/PATCH` (admin) · `POST /insurers/:id/aliases { alias }` (admin) | staff | Insurers |
| `GET /products?line=` · `POST/PATCH` (admin) | staff | Products |
| `GET /policies?q=&line=&insurer=&status=&insurerMatch=` · `GET /policies/:id` · `POST` · `PATCH` | staff | Policies |
| `GET /renewals?status=open&mine=&assignedTo=&withinDays=&line=&insurer=` | staff | Renewal pipeline |
| `GET /renewals/reminders?mine=true` | staff | 30/14/7-day and overdue reminders |
| `PATCH /renewals/:id { status, assignedTo, premium, note }` | staff | Move, assign, record premium (lapsed needs a note; renewed creates next year's renewal) |
| `POST /renewals/:id/reminders/:days` | staff | Tick off a reminder (30, 14 or 7) |
| `POST /imports/preview` (multipart `file`) | admin | Parse only: summary, issues, sample |
| `POST /imports` (multipart `file`) · `GET /imports` · `GET /imports/:id` · `GET /imports/:id/issues.csv` | admin | Import and history |
| `POST /leads/generate` | staff | Run the lead rules |
| `GET /leads?status=open&rule=&mine=&minScore=` · `GET /leads/:id` | staff | Leads, best first, with current consent |
| `PATCH /leads/:id { assignedTo, status, outcome: { result, note } }` | staff | Assign or record an outcome |
| `GET /leads/fairness` | staff | Average score by region and customer type |
| `GET /consents/customer/:id` · `POST /consents` · `POST /consents/unsubscribe` | staff | Marketing consent |
| `GET /dashboard?month=YYYY-MM&insurer=&staff=` | staff | Dashboard figures |
| `GET /audit?entity=&entityId=&action=&user=` | admin | Audit log |
