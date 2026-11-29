# Requirements traceability matrix

Each backlog story (Gantt workbook, Backlog sheet) is traced to the designed screen (W1–W8), the data and API that deliver it, and the automated test that proves it. Build status is as of 29 November 2026 (137 API tests and 11 UI tests passing).

| Story | Requirement (short) | MoSCoW | Design | Collections | API | Build status | Test |
|---|---|---|---|---|---|---|---|
| B01 | Import the multi-sheet register | Must | W8 | importbatches, policies, customers | `/api/imports` | Built: preview, error CSV, safe re-import | `imports.test.js`, `importer.test.js` |
| B02 | Normalise insurer and product names | Must | W8 | insurers, products | `/api/insurers` | Built: 28 insurers with register spellings | `matching.test.js` |
| B03 | Split and check +61 phones | Must | W8 | customers | import | Built | `phone.test.js` |
| B04 | Flag near-duplicate customers | Should | W5 | customers | `/api/customers/duplicates` | Built | `duplicates.test.js`, `similarity.test.js` |
| B05 | Fake data only | Must | all | n/a | n/a | Done: 0 real tokens | Validation script (Report Appendix B) |
| B06 | AUD, en-AU dates, +61 everywhere | Must | all | n/a | n/a | Built | `dates.test.js`, `format.test.js` |
| B07 | AU insurers and product lines | Must | W8 | insurers, products | `/api/insurers` | Built: 28 insurers, 26 products, 5 lines | `matching.test.js` |
| B08 | Login, roles, lockout | Must | W1 | users | `/api/auth` | Built | `auth.test.js`, `roles.test.js` |
| B09 | Renewal pipeline and reminders | Must | W3, W4 | renewals, policies | `/api/renewals` | Built: reminders 30, 14, 7 days | `renewals.test.js`, `reminders.test.js` |
| B10 | Leads from own data | Must | W7 | leads | `/api/leads` | Built: four rules | `leads.test.js` (unit and API) |
| B11 | Explainable lead score | Should | W7 | leads | `/api/leads` | Built: score explained in plain words | `leads.test.js`, `Leads.test.jsx` |
| B12 | Assign leads, log outcomes | Should | W7 | leads | `/api/leads/:id` | Built | `leads.test.js` |
| B13 | Consent and unsubscribe | Must | W7 | consents | `/api/consents` | Built | `leads.test.js` (no sale without consent) |
| B14 | Dashboards | Should | W2 | (aggregates) | `/api/dashboard` | Built | None yet (add in Sprint 1) |
| B15 | Audit log | Must | admin | auditlogs | `/api/audit` | Built | `customers.test.js` |
| B16 | Secrets, no .xlsx, headers | Must | n/a | n/a | n/a | Built: CI checks, Helmet, rate limits | CI workflow |
| B17 | External services get fake data only | Should | n/a | n/a | n/a | Rule in place | Provider list review (5.5) |
| B18 | Automated tests in CI | Must | n/a | n/a | all | 148 tests; 87% statement coverage on the API | CI |
| B19 | WCAG 2.1 AA | Should | all | n/a | n/a | 0 axe issues on 11 screens after fixes | axe run per screen |
| B20 | Cloud demo | Should | all | n/a | n/a | Not started (Sprint 3) | Staging link |
| B21 | Client UAT | Must | all | n/a | n/a | Not started (Sprint 4) | Signed UAT checklist |
| B22 | Expo demo | Must | all | n/a | n/a | Not started (Sprint 4) | Under 10 minutes |
| B23 | SMS/WhatsApp reminders | Could | W4 | reminders | n/a | Not planned yet | Only if Musts done |
| B24 | ML propensity model | Won't | n/a | n/a | n/a | Future work (ADR-005) | n/a |

Coverage: 22 of 24 stories map to a design and a control; B23 and B24 are deliberately out of scope. Designs W5 (family group) and W6 (commission) show the target look; commission tracking is future work under the frozen scope (R6).
