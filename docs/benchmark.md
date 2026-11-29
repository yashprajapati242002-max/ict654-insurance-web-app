# Benchmark: what other capstone teams do, and how PolicyNest compares

We cannot see other ICT654 teams' reports, so we compared ourselves with the published expectations of software capstone courses at other universities and with commercial insurance broker software. Researched 29 November 2026.

## 1. What other capstone teams put in their weekly reports

| Practice | Where it is required | PolicyNest before Week 5 | Now |
|---|---|---|---|
| Burndown or burnup chart | Bucknell CS479; UBC COSC 499 (burnup in the weekly team log) | Planned only, no chart | Release burnup from `pm/sprint-points.csv` ([burnup.png](design/burnup.png)) |
| Risk table revisited weekly, included in reports | URI ELECOMP risk tracking | Register in the Gantt workbook | Heat map Week 3 vs Week 5, trend and effectiveness ([risk-register.md](risk-register.md)) |
| Concrete fixes for each challenge, not "work harder" | Bucknell CS479 | Partly | Every new risk has an owner and a task ID |
| Tasks done / in progress / next, each with an owner and deliverable | NAU CS476; MSOE SE2800 standup format | Yes (Sections 1 and 10) | Same |
| Test report (pass/fail of a regression run) | UBC COSC 499 | Not reported | 137 API and 11 UI tests passing, 87% API statement coverage; each story mapped to its test ([traceability.md](traceability.md)) |
| Issues labelled feature, bug, risk, documentation on the board | uOttawa SEG4910 | Trello cards by Gantt ID | Same; add labels for risk and bug |
| Demo or screenshots of the running system | uOttawa SEG4910; URI sprint demos | Grey wireframes | High-fidelity designs plus screenshots of the running build ([wireframes.md](wireframes.md)) |
| Schedule assessment with a recovery plan | URI ELECOMP | Variance table | Same, plus burnup |
| Decision records with alternatives | Required by our own rubric (Distinction: "alternatives explicitly evaluated") | Short table | Weighted decision matrices ([decision-log.md](decision-log.md)) |

Sources: [Bucknell CS479 progress reports](https://eg.bucknell.edu/~cs479/2023-fall/assignments/02-03-progress.html), [URI ELECOMP weekly report format](https://web.uri.edu/elecomp-capstone/wp-content/uploads/sites/481/ELECOMP-SPR2023-WPR-Format.pdf), [URI risk tracking and agile](https://web.uri.edu/wp-content/uploads/sites/481/RiskTrackingandAgileCombinedShort2024.pdf), [NAU weekly task report](https://ceias.nau.edu/cs/CS_Capstone/Assignments/weeklyTaskReport.html), [MSOE sprint status reports](https://faculty-web.msoe.edu/hornick/Courses/se2800/Sprint%20progress%20reporting.html), [uOttawa status reporting](https://www.site.uottawa.ca/~lpeyton/status.html), [UBC COSC 499 project reports](https://cmps-people.ok.ubc.ca/bowenhui/499/lectures/5-projectsReports.pdf).

## 2. What typical teams do not do, and we do

* **A real client dataset, safely.** Most capstones use invented sample data. We converted a real 2,608-policy register into fake Australian data and prove it with a validation script (0 of 7,037 real tokens left).
* **A working, tested build early.** By Week 5 the PolicyNest build runs end to end on the fake register (2,526 renewals imported) with 148 automated tests, so our reports show running screens and measured results, not only plans.
* **Measured quality, not claimed quality.** Week 5 includes an `npm audit` (0 high or critical), a code review against OWASP and the APPs, and an axe accessibility audit of all eleven built screens (7 issues found and fixed the same day).
* **Compliance built into the design.** Consent records (Spam Act 2003, Do Not Call Register), an audit log (APP 11) and an overseas-data rule (APP 8) are in the schema and screens, not left as future work.
* **Explainable leads.** The lead score lists every factor and excludes personal attributes, with a fairness check (ADR-005).

## 3. Commercial broker software vs PolicyNest

| Capability | Document-centred broker tools (e.g. JAVLN Officetech) | General broker CRMs (e.g. BrokerCentral) | Spreadsheet (client today) | PolicyNest |
|---|---|---|---|---|
| Renewal pipeline with owners and reminders | Workflows "new business through to renewal" | Renewals view | Manual | Yes, with 30/14/7-day reminders |
| Family / group view across insurers | Filing by client and policy | Contact management | Group code column only | Yes (families, duplicate merge) |
| Commission tracking | Not in the product (sits in the broker system) | Yes | Separate sheets | Designed (W6); future work under the frozen scope |
| Lead generation from own data with reasons | No | No | No | Yes, explainable and consent-checked (W7) |
| Import of a messy register with preview | No | No | n/a | Yes (W8) |
| Audit trail | Immutable file notes | Audit trail | No | Yes (B15) |
| Australian compliance alignment | ASIC, APRA CPS 230, broker code | Not listed | No | APPs, Spam Act, AFCA details |
| Cost to a small office | Subscription | From about GBP 95 per user | Free | Free to run on the client's hosting |

Sources: [JAVLN Officetech CRM features](https://javln.com/officetech/features/crm), [BrokerCentral on Capterra](https://www.capterra.com.au/software/1036862/brokercentral). Feature claims are as listed by each vendor on 29 November 2026.

**Where we are weaker:** no insurer integrations (quotes are entered by hand), no SOC 2-style certification, and no customer self-service. These go into the final report's limitations and future work.

## 4. What we added this week because of this benchmark

1. Release burnup chart and a weekly points file.
2. Risk heat map with trend and effectiveness table.
3. Decision log with weighted matrices (7 decisions).
4. Security review of the build: dependency scan, control check, STRIDE threat model, APP checklist.
5. Accessibility audit of all eleven built screens with fixes, and a heuristic usability review.
6. Requirements traceability matrix (24 stories to screens, data, API and tests).
7. This benchmark.
