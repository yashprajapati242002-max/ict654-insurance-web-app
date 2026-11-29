# Decision log (architecture decision records)

Each decision records the context, the options, how we scored them and what follows. Scores are 1 (poor) to 5 (good); weights add up to 100. New decisions are added at the bottom and never deleted: a reversed decision gets a new entry that supersedes the old one.

## ADR-001 Build on the team's existing app (accepted, Week 5)

**Context.** The team already has a working insurance office app (React, Express, MongoDB) with renewals, family groups, quotations, claims, collections, commission and five staff roles. Sprint 1 was planned as a fresh build.

| Criterion (weight) | Rebuild from scratch | Build on the existing app | Configure an off-the-shelf CRM |
|---|---|---|---|
| Covers the Must stories by Week 10 (30) | 2 | 5 | 3 |
| Fits the client's family / group-code way of working (20) | 4 | 5 | 2 |
| Security and privacy we can control (15) | 5 | 3 | 4 |
| Shows advanced ICT skill for the capstone (15) | 4 | 4 | 1 |
| Cost and licences (10) | 5 | 5 | 2 |
| Risk of hidden defects (10) | 4 | 2 | 4 |
| **Weighted total** | **3.65** | **4.25** | **2.65** |

**Decision.** Build on the existing app. **Consequences.** We inherit 33 known dependency vulnerabilities, no tests and India-specific logic (R15, R16, R18), so Sprint 1 now starts with upgrades and tests on the routes we change. See [security-review.md](security-review.md).

## ADR-002 Keep MongoDB with references between collections (accepted)

Options: embed policies inside the family document; separate collections with references; move to PostgreSQL. Embedding makes "all March renewals by insurer" scan every family; PostgreSQL would mean rewriting the existing app's 13 models. References with indexes on `endDate`, `company` and `groupCode` serve both the family view and cross-family reports.

## ADR-003 Insurer names: alias list confirmed by an admin (accepted)

Options: manual find-and-replace; automatic fuzzy correction; alias list with fuzzy suggestions an admin confirms. The register has 158 spellings of about 29 insurers. Automatic correction could merge two different insurers silently; manual work repeats every import. Confirmed aliases are safe and reused (W8 "Names we could not match").

## ADR-004 Import with preview, never save on upload (accepted)

The existing import saves each row as it reads it, with no preview or undo (`importController.js`). We add a dry run that returns counts, unmatched names and an error report, and saves only after confirmation. Re-importing the same file updates by policy number instead of duplicating.

## ADR-005 Explainable rule-based lead scoring, not machine learning (accepted)

| Criterion (weight) | Rules with points | Machine learning (propensity model) |
|---|---|---|
| Staff can see why a lead scored high (30) | 5 | 2 |
| Enough labelled outcomes to train (25) | 5 | 1 (no history of sales outcomes yet) |
| Fairness can be checked factor by factor (25) | 5 | 3 |
| Accuracy once data exists (20) | 3 | 4 |
| **Weighted total** | **4.60** | **2.40** |

ML stays as future work (B24) once call outcomes have been logged for a few months.

## ADR-006 Session token in an httpOnly cookie only (accepted, changes the existing app)

The existing app stores the token in `localStorage` and a cookie for 7 days. Any injected script can read `localStorage` (OWASP HTML5 Security Cheat Sheet). We keep only the httpOnly, `SameSite=Strict` cookie with an 8-hour life.

## ADR-007 Keep the app's own UI and Tailwind design (accepted, Week 5)

Grey low-fidelity wireframes were replaced by the existing UI after the team asked for the same UI and UX. New screens (Leads, Import) are built in the same React and Tailwind style, so staff do not have to learn a second look.
