# Accessibility audit and usability review (Week 5)

## 1. Automated audit of the build (axe-core 4.10, WCAG 2.2 A and AA rules)

Run on 29 November 2026 against all eleven screens of the PolicyNest build in this repository, on the fake register, logged in as admin.

| Screen | First run | After fixes |
|---|---|---|
| Login, Dashboard, Customers, Leads, Import, Policies, Insurers, Duplicates, Users | 0 | 0 |
| Renewals | 5 serious: "Unassigned" text at 3.0:1 contrast | 0 |
| Audit log | 2 serious: record ids at 3.0:1 contrast | 0 |

Fix: `text-slate-400` replaced by `text-slate-500` for text in Renewals, Leads, Audit log and the dialog close button; `slate-400` is kept for borders only. UI tests still pass (11 of 11).

The two design prototypes in [`design/screens/`](design/screens/) (Leads, Import) were audited the same way: the first run found 8 unnamed drop-downs and 23 low-contrast elements; after linking labels to fields and darkening greys, only one shared sidebar caption remains.

Target for every new screen: 0 critical and 0 serious, and Lighthouse accessibility 90+ (B19).

## 2. Heuristic usability review of the build (Nielsen's 10 heuristics)

Walked through the two user flows (work a renewal, follow up a lead). Severity 0 to 4 (4 = must fix before UAT).

| Heuristic | Finding | Screen | Severity | Change |
|---|---|---|---|---|
| Visibility of system status | Overdue renewals carry a text badge ("Overdue 28d"), not colour alone | Renewals | 0 (good) | Keep |
| Visibility of system status | Duplicates and Audit log show only "Loading…" for several seconds on 2,500+ records | Duplicates, Audit log | 2 | Skeleton rows and paging |
| Match with the real world | Insurer brands with their legal names and register spellings | Insurers | 0 (good) | Keep |
| User control and freedom | Import has Preview before Import | Import | 0 (good) | Keep |
| Error prevention | Leads page reminds staff to check consent and the Do Not Call Register before offering a new product | Leads | 0 (good) | Keep |
| Recognition rather than recall | Each lead score is explained in plain words (UI-tested) | Leads | 0 (good) | Keep; add the factor list layout from W7 |
| Consistency and standards | Built screens use a green theme; the design system (W1–W8) uses navy and sky blue | all | 2 | Restyle to the design system in Sprint 1 (R15) |
| Flexibility and efficiency | "Only mine" filter on Renewals and Leads | Renewals, Leads | 0 (good) | Keep |
| Aesthetic and minimalist design | Renewals table has 9 columns at 1440 px | Renewals | 1 | Card layout from the W4 design |
| Help and documentation | Empty Leads page explains what to do next | Leads | 0 (good) | Keep |

Next step: a short think-aloud test with two staff from the client on fake data during UAT (5.7).
