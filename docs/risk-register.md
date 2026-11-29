# Risk register (updated Week 5)

Score = likelihood × impact (1 to 5 each): 15+ high, 8 to 14 medium, below 8 low. Source data: [`pm/risks.csv`](pm/risks.csv); `python3 docs/pm/charts.py` redraws the heat map and burnup.

![Risk heat map, Week 3 vs Week 5](design/risk-heatmap.png)

## Changes since Report 1

| ID | Risk | Week 3 | Week 5 | Why it moved | Next action (owner) |
|---|---|---|---|---|---|
| R1 | Real data leaks | 15 High | 10 Medium | Fake register finished and checked (0 real tokens); screenshots use fake data only | CI check that rejects .xlsx (Abdul Sami) |
| R3 | Model cannot hold multi-insurer families | 9 Medium | 6 Low | Schema links customers to families by group code; the fake register imported into 2,526 renewals across insurers | Test five tricky families (Yash) |
| R11 | Due dates assumed | 12 Medium | Closed | Dates confirmed, plan re-baselined | None |
| R13 (new) | Report 2 in the busiest design week | n/a | 9 Medium | Report dates moved forward | Sections shared out (Yash) |
| R14 (new) | Report 3 in Christmas week | n/a | 9 Medium | Same | Draft early, in Week 6 (Yash) |
| R15 (new) | Built screens do not yet match the designed UI | n/a | 9 Medium | Heuristic review: the build uses a green theme, the prototypes navy | Restyle to the design system in Sprint 1 (Mohammed) |
| R16 (new) | Moderate vulnerabilities in a production dependency | n/a | 6 Low | `npm audit`: 0 high or critical; 2 moderate through `exceljs` | CI blocks high/critical; update when patched (Abdul Sami) |
| R17 (new) | Accessibility regressions as screens are added | n/a | 6 Low | axe found 7 contrast issues on 2 of 11 screens, fixed the same day | Run axe on every new screen (Mohammed) |
| R18 (new) | Import edge cases in the register | n/a | 9 Medium | Fake-register import: 3 errors, 50 warnings, 5 blank or unknown product labels | Review the error report with the cleaning rules (Abdul Sami) |

Unchanged: R2 (12), R4 (6), R5 (9), R6 (16, still high), R7 (10), R8 (8), R9 (6), R10 (9), R12 (6).

## Effectiveness of last period's actions

| Action from Report 1 | Result | Effective? |
|---|---|---|
| Convert the data to fake Australian data (R1) | 0 matches for 7,037 real tokens checked | Yes |
| Confirm due dates (R11) | Dates confirmed; Gantt and Trello re-baselined the same week | Yes |
| Start the schema from family group codes (R3) | Fake register imported with families intact | Yes |
| Scope frozen after the Proposal (R6) | No new features added; Leads and Import were already in scope | So far |
