# PolicyNest architecture and database schema (Gantt 2.3)

## System overview

```
 Browser (React + Vite + Tailwind)          Node.js API (Express)                    MongoDB
 ┌───────────────────────────────┐  HTTPS  ┌──────────────────────────────────┐    ┌────────────────┐
 │ Public website · enquiry form │ ──────► │ Helmet · CORS · rate limits       │    │ users          │
 │ Dashboard · My Desk · Renewals│ cookie  │ JWT auth (httpOnly cookie)        │ ─► │ customers      │
 │ Groups · Customers · Claims   │ ◄────── │ Role checks (5 roles)             │    │ policies       │
 │ Collections · Commission      │  JSON   │ Routes → services → Mongoose      │    │ claims         │
 │ Leads · Import · Audit log    │         │ Services: importer, matching,     │    │ collections    │
 └───────────────────────────────┘         │ duplicates, lead engine, scoring, │    │ commissions    │
                                           │ commissions, expiry job           │    │ quotations     │
                                           │ Audit log on every view/change    │    │ leads/consents │
                                           └──────────────────────────────────┘    │ logs, files …  │
                                                                                   └────────────────┘
```

* **client/** is a single-page React app. It talks only to `/api` and never stores the token in JavaScript: the server sets an `httpOnly`, `SameSite=Strict` cookie.
* **server/** is an Express 5 API. Routes stay thin; the rules live in `src/services` and `src/utils` so they can be unit tested without a database.
* **MongoDB** (Atlas for staging, local or in-memory for development and tests) through Mongoose models in `server/src/models`.

## Collections

| Collection | Purpose | Key fields |
|---|---|---|
| `users` | Staff logins | `email` (unique), `passwordHash` (bcrypt, 12 rounds), `role` (`owner`, `manager`, `renewal_employee`, `collection_employee`, `claim_employee`), `isActive`, `registerAliases` (names in the old GIVEN TO column), `failedLogins`, `lockUntil`, `lastLogin` |
| `customers` | Policy holders (people or businesses) | `name`, `title`, `nameKey` (cleaned for matching), `phone` (main number), `phones[]` (`raw`, `e164`, `valid`), `email`, `groupCode` (family or business group), `isBusiness`, `referrerCode`, `agency`, `flags[]`, `mergedInto` |
| `policies` | One cover held by one customer | `customerId`, `type` (department: `health`, `motor_2w`, `motor_4w`, `gcv`, `pa`, `life`, `term`, `other`), `company`, `policyNumber`, `productName`, `premium` (AUD), `startDate`, `endDate`, `status` (`active`/`expired`/`renewed`/`cancelled`), `renewalStatus`, `assignedTo`, `renewalHistory[]`, `documents[]`, import trail (`insurerRaw`, `insurerMatch`, `flags[]`, `importKey`, `source`) |
| `policyquotations` | Renewal quotes from several insurers | `policyId`, `company`, `premium`, `sumInsured`, `commissionRate`, `selected` |
| `claims` | Claims a customer makes on a policy | `customerId`, `policyId`, `claimType`, `dateOfClaim`, `claimAmount`, `status`, `notes[]` |
| `collections` | Premium payments received | `customerId`, `policyId`, `amount`, `dueAmount`, `mode` (card, bank transfer, BPAY, direct debit, cash, cheque), `status`, `date`, `reference` |
| `commissions` | Commission owed by insurers | `policyId`, `company`, `commissionType` (`agent`, `ado` override, `contest`, `standard`), `percent`, `amount`, `status`, `paidDate` |
| `contests` | Insurer sales contests | `name`, `startDate`, `endDate`, `status`, `targetPremium` |
| `groupdocuments` | Documents for a family or business group | `groupCode`, `name`, `dept`, `fileId`, `policyId` |
| `storedfiles` | Uploaded files (kept in MongoDB, max 10 MB) | `name`, `mimeType`, `size`, `data`, `uploadedBy` |
| `reminders` · `escalations` · `dailylogs` | Staff work: call-backs, escalations to a manager, daily call and activity log | reminders: `userId`, `title`, `dueDate`, `done`; escalations: `fromUser`, `toRole`, `status`; daily logs: `userId`, `date`, `callsAttended`, `activities[]` |
| `contacts` | Website enquiries | `name`, `phone`, `email`, `policyType`, `message`, `marketingConsent`, `status` |
| `insurers` · `products` | Reference data | `name`, `aliases[]` (spellings seen in the register), `lines[]` |
| `leads` | Sales opportunities found in our own data | `customer`, `groupCode`, `policy`, `rule`, `reasons[]`, `score`, `scoreBreakdown[]`, `status`, `assignedTo`, `outcome`, `requiresConsent` |
| `consents` | Marketing consent (Spam Act 2003) | `customer`, `channel` (`phone`/`sms`/`email`), `status` (`granted`/`withdrawn`), `source`, `recordedBy` |
| `auditlogs` | Who viewed or changed what | `at`, `user`, `action`, `entity`, `entityId`, `summary`, `ip` |
| `importbatches` | One Excel import | `fileName`, `uploadedBy`, `summary`, `issues[]` (sheet, row, field, message) |

Relationships: customers that share a **groupCode** are one family or business; a **customer** has many **policies**; a **policy** has quotations, claims, collections and commission entries; **leads** and **consents** belong to a customer.

## Renewals from the register

The register records the renewal **month** only. On import each policy gets an end date in its next renewal month (the day is spread across the 1st to the 28th and the policy is flagged "Renewal day estimated" for staff to confirm), a start date one year earlier, and status `expired` if the date has passed or `cancelled` for rows marked cancelled or old entry. Re-importing the same file updates policies instead of duplicating them and keeps the renewal work staff have already done. A background job marks active policies `expired` once their end date passes.

## Data-quality rules (Gantt 2.5)

| Problem in the register | Rule in PolicyNest | Code |
|---|---|---|
| ~160 spellings of ~29 insurers | Strip legal words (LIMITED, PTY, INSURANCE…), keep the brand after "T/A", then exact alias match or Jaro-Winkler ≥ 0.9. Unknown names are flagged `unmapped`, never dropped. Admins add aliases. | `services/matching.js` |
| ~90 product labels with typos | Correct each word to the closest vocabulary word, then match product rules (e.g. HOSPITAL + EXTRAS). Tier words (GOLD, FAMILY…) kept as `tier`. | `services/matching.js`, `data/products.js` |
| Two or three numbers per phone cell, spaces, scientific notation, 9 digits | Split, clean, add the missing leading 0, validate with libphonenumber (AU), store each as E.164 (`+61…`). Invalid numbers are kept and flagged. | `utils/phone.js` |
| Dates as real dates and as text, month names | Day-first parsing (`dd/mm/yyyy`), Excel serials, month names with the year taken from the row. Stored as UTC midnight of the Australian calendar day. | `utils/dates.js` |
| Values in the wrong column, "DOUBLE ENTRY", "OLD ENTRY" | Row flags in the import error report; remarks kept on the policy. | `services/importer.js` |
| Near-duplicate customers in a group | Jaro-Winkler on cleaned names inside the same group code, shown to staff to merge (never merged automatically). | `services/duplicates.js` |

## Security baseline (Gantt 2.7)

* Secrets only in `.env` (see `server/.env.example`); spreadsheets and `.env` blocked by `.gitignore` and checked in CI.
* Helmet security headers, CORS limited to the client origin, rate limits on the API and a tighter one on login.
* Passwords hashed with bcrypt; at least 10 characters with a letter and a number; account locked for 15 minutes after 5 failed logins.
* JWT in an `httpOnly`, `SameSite=Strict` cookie (8 hour expiry); deactivated users lose access on their next request.
* Every view and change of customer data is written to the audit log.
