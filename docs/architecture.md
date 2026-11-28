# PolicyNest architecture and database schema (Gantt 2.3)

## System overview

![PolicyNest system architecture](design/architecture.png)

Full field-level schema: [database-schema.md](database-schema.md) and the [ER diagram](design/er-diagram.png). Screens and flows: [wireframes.md](wireframes.md).

Text version of the diagram:

```
 Browser (React + Vite + Tailwind)          Node.js API (Express)                    MongoDB
 ┌───────────────────────────────┐  HTTPS  ┌──────────────────────────────────┐    ┌───────────────┐
 │ Login · Dashboard · Renewals  │ ──────► │ Helmet · CORS · rate limit        │    │ users         │
 │ Leads · Customers · Policies  │ cookie  │ JWT auth (httpOnly cookie)        │ ─► │ families      │
 │ Insurers · Import · Audit log │ ◄────── │ Role checks (admin / staff)       │    │ customers     │
 └───────────────────────────────┘  JSON   │ Routes → services → Mongoose      │    │ insurers      │
                                           │ Services: matching, importer,     │    │ products      │
                                           │ duplicates, reminders, lead       │    │ policies      │
                                           │ engine, scoring, dashboard        │    │ renewals      │
                                           │ Audit log on every view/change    │    │ leads         │
                                           └──────────────────────────────────┘    │ consents      │
                                                                                   │ auditlogs     │
                                                                                   │ importbatches │
                                                                                   └───────────────┘
```

* **client/** is a single-page React app. It talks only to `/api` and never stores the token in JavaScript: the server sets an `httpOnly`, `SameSite=Strict` cookie.
* **server/** is an Express 5 API. Routes stay thin; the rules live in `src/services` and `src/utils` so they can be unit tested without a database.
* **MongoDB** (Atlas for staging, local or in-memory for development and tests) through Mongoose models in `server/src/models`.

## Collections

| Collection | Purpose | Key fields |
|---|---|---|
| `users` | Staff logins | `email` (unique), `passwordHash` (bcrypt, 12 rounds), `role` (`admin`/`staff`), `active`, `registerAliases` (names used in the old GIVEN TO column), `failedLogins`, `lockUntil` |
| `families` | Family / group (register GROUP CODE) | `code` (unique), `name`, `notes` |
| `customers` | Policy holders (people or businesses) | `family`, `title`, `fullName`, `nameKey` (cleaned for matching), `isBusiness`, `phones[]` (`raw`, `e164`, `valid`, `type`, `note`), `referrerCode`, `agency`, `flags[]`, `mergedInto` |
| `insurers` | Australian insurers | `name` (brand), `legalName`, `lines[]` (`HEALTH`, `MOTOR`, `LIFE_PA`, `SME`, `HOME`), `aliases[]` (spellings seen in the register) |
| `products` | Product catalogue | `code`, `name`, `line`, `aliases[]` |
| `policies` | One cover held by one customer | `customer`, `family`, `product`, `productRaw`, `tier`, `insurer`, `insurerRaw`, `insurerMatch`, `vehicle`, `premium` (AUD), `lastRenewalMonth`, `status`, `remarks`, `flags[]`, `source` (sheet/row/batch) |
| `renewals` | The next renewal of a policy and its pipeline | `policy`, `customer`, `family`, `dueDate`, `status` (`upcoming` → `contacted` → `quoted` → `renewed` / `lapsed`), `assignedTo`, `premium`, `history[]`, `remindersDone[]` |
| `leads` | Sales opportunities found in our own data | `customer`, `family`, `rule`, `ruleKey`, `title`, `reasons[]`, `score`, `scoreBreakdown[]`, `status`, `assignedTo`, `outcome`, `requiresConsent` |
| `consents` | Marketing consent (Spam Act 2003) | `customer`, `channel` (`phone`/`sms`/`email`), `status` (`granted`/`withdrawn`), `source`, `recordedBy`, `at` |
| `auditlogs` | Who viewed or changed what | `at`, `user`, `action`, `entity`, `entityId`, `summary`, `ip` |
| `importbatches` | One Excel import | `fileName`, `uploadedBy`, `summary`, `issues[]` (sheet, row, field, message) |

Relationships: a **family** has many **customers**; a **customer** has many **policies**; each **policy** has one open **renewal** at a time; **leads** and **consents** belong to a customer.

## Data-quality rules (Gantt 2.5)

| Problem in the register | Rule in PolicyNest | Code |
|---|---|---|
| ~160 spellings of ~29 insurers | Strip legal words (LIMITED, PTY, INSURANCE…), keep the brand after "T/A", then exact alias match or Jaro-Winkler ≥ 0.9. Unknown names are flagged `unmapped`, never dropped. Admins add aliases. | `services/matching.js` |
| ~90 product labels with typos | Correct each word to the closest vocabulary word, then match product rules (e.g. HOSPITAL + EXTRAS). Tier words (GOLD, FAMILY…) kept as `tier`. | `services/matching.js`, `data/products.js` |
| Two or three numbers per phone cell, spaces, scientific notation, 9 digits | Split, clean, add the missing leading 0, validate with libphonenumber (AU), store each as E.164 (`+61…`). Invalid numbers are kept and flagged. | `utils/phone.js` |
| Dates as real dates and as text, month names | Day-first parsing (`dd/mm/yyyy`), Excel serials, month names with the year taken from the row. Stored as UTC midnight of the Australian calendar day. | `utils/dates.js` |
| Values in the wrong column, "DOUBLE ENTRY", "OLD ENTRY" | Row flags in the import error report; remarks kept on the policy. | `services/importer.js` |
| Near-duplicate customers in a family | Jaro-Winkler on cleaned names inside the same family, shown to staff to merge (never merged automatically). | `services/duplicates.js` |

## Security baseline (Gantt 2.7)

* Secrets only in `.env` (see `server/.env.example`); spreadsheets and `.env` blocked by `.gitignore` and checked in CI.
* Helmet security headers, CORS limited to the client origin, rate limits on the API and a tighter one on login.
* Passwords hashed with bcrypt; at least 10 characters with a letter and a number; account locked for 15 minutes after 5 failed logins.
* JWT in an `httpOnly`, `SameSite=Strict` cookie (8 hour expiry); deactivated users lose access on their next request.
* Every view and change of customer data is written to the audit log.
