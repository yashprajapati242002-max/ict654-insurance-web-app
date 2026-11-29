# Security and privacy review of the existing app (Week 5)

PolicyNest is built on the team's existing app, so before adding anything we reviewed what we are inheriting. The review ran on 29 November 2026 against the app running locally on the fake register only.

## 1. Dependency scan (`npm audit`)

| Package set | Critical | High | Moderate | Low | Total |
|---|---|---|---|---|---|
| backend | 2 | 9 | 6 | 0 | 17 |
| frontend | 0 | 9 | 6 | 1 | 16 |

Critical and high findings that matter for PolicyNest:

| Package | Severity | Why it matters here | Planned fix (task) |
|---|---|---|---|
| mongoose | critical | Prototype pollution through update casting; every API writes through Mongoose | Upgrade to the patched 8.x release (2.7) |
| proxy-addr (via express) | critical | IP spoofing through trusted-proxy settings; affects rate limits and audit IPs | Upgrade express and its dependencies (2.7) |
| xlsx (SheetJS) | high | Prototype pollution when reading a crafted workbook; the import reads uploaded Excel files | Move to the maintained SheetJS build from its own CDN, or `exceljs`, and parse in a sandboxed step (3.1) |
| nodemailer | high | Mail could reach an unintended domain; renewal reminders are emailed | Upgrade (2.7) |
| cloudinary, multer-storage-cloudinary | high | Argument injection through upload parameters | Upgrade; validate file names (2.7) |
| axios, follow-redirects, form-data | high | Credential leaks on redirect, header injection | Upgrade (2.7) |
| vite, postcss and build tools | high | Development server only, not in the production build | Upgrade during 2.6 |

Rule from now on: CI fails on any new critical or high finding (story B16).

## 2. Code review findings

| # | Finding in the existing code | Risk | Change for PolicyNest |
|---|---|---|---|
| S1 | The login token is kept in `localStorage` as well as in a cookie, and lasts 7 days | A script injected into any page can read it | httpOnly cookie only, 8-hour session, refresh on activity (2.6) |
| S2 | No limit on login attempts and no lockout | Password guessing | Rate limit on `/auth` and lockout after repeated failures (2.6, B08) |
| S3 | No general rate limiting (Helmet and CORS are already on) | Scraping of customer lists | `express-rate-limit` on the API (2.7) |
| S4 | No audit log of who viewed or changed a customer | Cannot meet APP 11 or investigate a leak | `auditlogs` collection and middleware (5.1, B15) |
| S5 | Policy documents are sent to an external AI service to extract fields, and files are stored with a cloud file host | Personal information leaves Australia (APP 8) | Off for the capstone; only fake documents if demonstrated (B17) |
| S6 | No marketing consent records | Calls or messages without consent breach the Spam Act 2003 and the Do Not Call Register | `consents` collection, checked before contact (4.5, B13) |
| S7 | No automated tests (0 test files) | Our changes can silently break existing features | Jest and Supertest on the routes we touch first (5.2, B18) |

## 3. Threat model (STRIDE)

| Threat | Example in PolicyNest | Control |
|---|---|---|
| Spoofing | Someone logs in as a staff member | bcrypt passwords, lockout, short sessions (S1, S2) |
| Tampering | A crafted Excel file or request changes data it should not | Patched Mongoose and SheetJS, server-side validation, import preview before saving |
| Repudiation | A staff member denies changing a renewal | Audit log with user, time and before/after values (S4) |
| Information disclosure | Customer list copied or sent overseas | Role-based routes, rate limits, no real data in external services (S3, S5) |
| Denial of service | Large upload or a request flood | Upload size limits, rate limits, patched body-parser |
| Elevation of privilege | A renewal employee calls an owner-only route | `authorize(...roles)` on every route, checked by a test per route (5.1) |

## 4. Privacy check against the Australian Privacy Principles

| APP | What it asks | Status in the existing app | PolicyNest |
|---|---|---|---|
| APP 1 Open and transparent | Privacy policy | None for staff tools | Privacy notice page and data map (5.5) |
| APP 3 Collection | Collect only what is needed | Stores vehicle, health and family data | Field list reviewed in `database-schema.md`; no new sensitive fields |
| APP 6 Use or disclosure | Use only for the purpose collected | Cross-sell lists use all customers | Leads only for customers with consent (4.5) |
| APP 7 Direct marketing | Opt-out for marketing | No opt-out | One-step unsubscribe, consent record (B13) |
| APP 8 Cross-border | Overseas providers | External AI and file host | Fake data only (B17) |
| APP 10 Quality | Keep data accurate | Messy import | Cleaning rules and error report (3.2) |
| APP 11 Security | Protect and destroy | No audit log, long sessions | S1 to S4 |
| APP 12/13 Access and correction | Customers can see and correct data | Not supported | Logged as future work (B24 area) |

Sources: OAIC, *Australian Privacy Principles*; OWASP Top 10 (2021); *Spam Act 2003* (Cth).
