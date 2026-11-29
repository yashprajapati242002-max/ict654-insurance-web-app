# Requirements traceability matrix

Each backlog story (Gantt workbook, Backlog sheet) is traced to the screen, data and API that deliver it and to the test that will prove it. "Existing" means the team's app already does part of it; the gap column says what PolicyNest adds.

| Story | Requirement (short) | MoSCoW | Screen | Collections | API | Existing app | Gap PolicyNest closes | Test (planned) |
|---|---|---|---|---|---|---|---|---|
| B01 | Import the multi-sheet register | Must | W8 | policies, customers, importbatches | `POST /policies/import-excel` | Partial: one sheet, saves at once | Preview, all five sheets, error report | Import fake workbook: 2,608 policies, error CSV |
| B02 | Normalise insurer and product names | Must | W8 | insurers | `/insurers` | Fixed Indian list | AU list and admin aliases | 158 spellings map to about 29 insurers |
| B03 | Split and check +61 phones | Must | W8 | customers | import | No | libphonenumber parsing | Cell with 3 numbers gives 3 valid +61 |
| B04 | Flag near-duplicate customers | Should | W5 | customers | `/customers/duplicates` | No | Match within group code | Known pairs in fake data found |
| B05 | Fake data only | Must | all | n/a | n/a | n/a | Validation script | 0 real tokens (Appendix B) |
| B06 | AUD, en-AU dates, +61 everywhere | Must | all | n/a | n/a | Indian formats | Formatting helper | Snapshot of W2–W8 |
| B07 | AU insurers and product lines | Must | W6, W8 | insurers | `/insurers` | Indian insurers | 24 AU insurers, product map | Seeded list check |
| B08 | Login, roles, lockout | Must | W1 | users | `/auth` | Login and 5 roles, no lockout | Lockout, short session | 6th wrong password returns 423 |
| B09 | Renewal pipeline and reminders | Must | W3, W4 | policies, reminders | `/policies/renewals` | Yes (30/15/7/3/1-day emails) | Owner per renewal | Every renewal has owner and status |
| B10 | Leads from own data | Must | W7 | leads | `/leads` | Cross-Sell lists only | Lead records with source and status | Each lead shows its rule |
| B11 | Explainable lead score | Should | W7 | leads | `/leads/:id/score` | No | Factor list, fairness check | Score equals sum of factors |
| B12 | Assign leads, log outcomes | Should | W7 | leads | `/leads/:id` | No | Owner and outcome | Cannot close without outcome |
| B13 | Consent and unsubscribe | Must | W7 | consents | `/consents` | No | Consent check before contact | Lead without consent blocked |
| B14 | Dashboards | Should | W2 | (aggregates) | `/dashboard` | Yes | AU insurers, filters | Totals match the seed |
| B15 | Audit log | Must | admin | auditlogs | middleware | No | Every view and change logged | View customer creates a log row |
| B16 | Secrets, no .xlsx, headers | Must | n/a | n/a | n/a | Helmet on | CI checks, rate limits | CI fails on .xlsx or critical audit |
| B17 | External services get fake data only | Should | n/a | n/a | n/a | External AI and file host | Switched off for real data | Provider list reviewed |
| B18 | Automated tests in CI | Must | n/a | n/a | all | 0 tests | Jest, Supertest, Vitest | CI green, 70% API coverage |
| B19 | WCAG 2.1 AA | Should | all | n/a | n/a | 583 critical issues (axe) | Fix plan in accessibility-audit.md | 0 critical, Lighthouse 90+ |
| B20 | Cloud demo | Should | all | n/a | n/a | n/a | Staging deploy | Link works on fake data |
| B21 | Client UAT | Must | all | n/a | n/a | n/a | Signed checklist | Signed UAT |
| B22 | Expo demo | Must | all | n/a | n/a | n/a | Scripted walkthrough | Under 10 minutes |
| B23 | SMS/WhatsApp reminders | Could | W4 | reminders | n/a | WhatsApp link only | Provider sandbox | Only if Musts done |
| B24 | ML propensity model | Won't | n/a | n/a | n/a | n/a | Future work (ADR-005) | n/a |

Coverage: 22 of 24 stories have a screen or control mapped; B23 and B24 are deliberately out of scope.
