# Security and privacy review of the PolicyNest build (Week 5)

Run on 29 November 2026 against the code in this repository (`server/`, `client/`), running locally on the fake register only.

## 1. Dependency scan (`npm audit`)

| Package set | Critical | High | Moderate | Low | Total |
|---|---|---|---|---|---|
| server, all dependencies | 0 | 0 | 20 | 0 | 20 |
| server, production only | 0 | 0 | 2 | 0 | 2 |
| client | 0 | 0 | 0 | 0 | 0 |

The 18 development-only findings sit in the Jest test runner's dependency chain and never ship. The 2 production findings come through `exceljs` (its `uuid` dependency). CI already fails the build on any high or critical production finding (`npm audit --omit=dev --audit-level=high` in `.github/workflows/ci.yml`). Action: watch for an `exceljs` release that updates `uuid` (R16).

## 2. Controls checked in the code

| Control | Where | Status |
|---|---|---|
| Security headers | `helmet()` in `server/src/app.js` | Done |
| Rate limits | 300 requests a minute on `/api`, stricter limiter on login (`routes/auth.js`) | Done |
| Request size limit | `express.json({ limit: '1mb' })`, workbook upload up to 10 MB | Done |
| Passwords | bcrypt with 12 rounds (`models/User.js`) | Done |
| Lockout | `failedLogins` and `lockUntil` on the user; admin can unlock | Done, tested (`auth.test.js`) |
| Session | JWT only in an httpOnly, `SameSite=Strict` cookie, 8 hours; `Secure` behind HTTPS | Done |
| Role checks | Admin-only routes for staff accounts, insurers and the audit log | Done, tested (`roles.test.js`) |
| Audit log | Middleware records every view and change of customer data (`middleware/audit.js`) | Done |
| Consent | `consents` collection checked before a lead can be worked | Done, tested (`leads.test.js`) |
| No spreadsheets or `.env` in git | CI step rejects `.xlsx`, `.csv` and `.env` files | Done |
| Secrets | `.env` only, `.env.example` has placeholders | Done |

Found during the review: the seed script crashes after a successful import because it reads `result.errors`, which the importer no longer returns (the import itself completes: 2,526 renewals). Logged as a defect for Sprint 1.

## 3. Threat model (STRIDE)

| Threat | Example in PolicyNest | Control in the build |
|---|---|---|
| Spoofing | Someone guesses a staff password | bcrypt, login rate limit, lockout, 8-hour session |
| Tampering | A crafted Excel file or request changes data it should not | Server-side validation, import preview before saving, Mongoose schemas |
| Repudiation | A staff member denies changing a renewal | Audit log with user, time and summary of the change |
| Information disclosure | Customer list scraped or sent overseas | Role checks, rate limits, fake data only in hosted environments |
| Denial of service | Large upload or request flood | 1 MB JSON limit, 10 MB workbook limit, rate limits |
| Elevation of privilege | Staff calls an admin-only route | Role middleware on every admin route, tested per route |

## 4. Privacy check against the Australian Privacy Principles

| APP | What it asks | PolicyNest |
|---|---|---|
| APP 1 Open and transparent | Privacy policy | Privacy notice page and data map (5.5) |
| APP 3 Collection | Collect only what is needed | Field list in `database-schema.md`; no health details beyond product names |
| APP 6 Use or disclosure | Use only for the purpose collected | Renewal contact is service; a new product needs consent (Leads page banner) |
| APP 7 Direct marketing | Opt-out | One-step unsubscribe, consent records (B13) |
| APP 8 Cross-border | Overseas providers | Fake data only in hosting and any external service (B17) |
| APP 10 Quality | Keep data accurate | Cleaning rules, duplicate merge, import error report |
| APP 11 Security | Protect and destroy | Section 2 controls, audit log |
| APP 12/13 Access and correction | Customers can see and correct data | Future work |

Sources: OAIC, *Australian Privacy Principles*; OWASP Top 10 (2021); *Spam Act 2003* (Cth).
