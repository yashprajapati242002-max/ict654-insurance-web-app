# Risk register (updated Week 5)

Score = likelihood × impact (1 to 5 each): 15+ high, 8 to 14 medium, below 8 low. Source data: [`pm/risks.csv`](pm/risks.csv); `python3 docs/pm/charts.py` redraws the heat map and burnup.

![Risk heat map, Week 3 vs Week 5](design/risk-heatmap.png)

## Changes since Report 1

| ID | Risk | Week 3 | Week 5 | Why it moved | Next action (owner) |
|---|---|---|---|---|---|
| R1 | Real data leaks | 15 High | 10 Medium | Fake register finished and checked (0 real tokens); screenshots use fake data only | CI check that rejects .xlsx (Abdul Sami) |
| R3 | Model cannot hold multi-insurer families | 9 Medium | 6 Low | Existing app links customers by `groupCode`; one family shown with 31 policies across insurers (W5) | Test five tricky families (Yash) |
| R8 | Data processed overseas (APP 8) | 8 Medium | 12 Medium | Existing app sends documents to an external AI service and a cloud file host | Keep both off for real data (Yash) |
| R11 | Due dates assumed | 12 Medium | Closed | Dates confirmed, plan re-baselined | None |
| R13 (new) | Report 2 in the busiest design week | n/a | 9 Medium | Report dates moved forward | Sections shared out (Yash) |
| R14 (new) | Report 3 in Christmas week | n/a | 9 Medium | Same | Draft early, in Week 6 (Yash) |
| R15 (new) | Known vulnerable packages in the existing app | n/a | 16 High | `npm audit`: 2 critical, 18 high across both apps | Upgrade in 2.7; CI blocks new critical/high (Abdul Sami) |
| R16 (new) | No automated tests in the existing app | n/a | 12 Medium | 0 test files found | Tests on every route we change (Abdul Sami) |
| R17 (new) | Existing screens fail accessibility checks | n/a | 12 Medium | axe: 583 critical, 92 serious elements on six screens | Component-level fixes in 5.4 (Mohammed) |
| R18 (new) | India-specific logic hidden in the existing app | n/a | 9 Medium | Found ₹ and lakh formats, Indian insurer lists and commission partners hard-coded | Search for and replace every market-specific value; checklist in PR (Yash) |

Unchanged: R2 (12), R4 (6), R5 (9), R6 (16, still high), R7 (10), R9 (6), R10 (9), R12 (6).

## Effectiveness of last period's actions

| Action from Report 1 | Result | Effective? |
|---|---|---|
| Convert the data to fake Australian data (R1) | 0 matches for 7,037 real tokens checked | Yes |
| Confirm due dates (R11) | Dates confirmed; Gantt and Trello re-baselined the same week | Yes |
| Start the schema from family group codes (R3) | Existing app already does this; risk lowered | Yes |
| Scope frozen after the Proposal (R6) | No new features added; Leads and Import were already in scope | So far |
