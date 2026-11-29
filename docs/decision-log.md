# Decision log (architecture decision records)

Each decision records the context, the options, how we scored them and what follows. Scores are 1 (poor) to 5 (good); weights add up to 100. New decisions are added at the bottom and never deleted: a reversed decision gets a new entry that supersedes the old one.

## ADR-001 Build PolicyNest as a new custom web app (accepted)

**Context.** The client keeps renewals in a multi-sheet Excel register. The options were a custom build, a commercial broker CRM, or a low-code app on top of the spreadsheet.

| Criterion (weight) | New custom web app | Commercial broker CRM | Low-code app over the spreadsheet |
|---|---|---|---|
| Fits the family / group-code way of working (25) | 5 | 2 | 3 |
| Lead generation and compliance built in (20) | 5 | 2 | 2 |
| Security and privacy we can control (15) | 5 | 4 | 2 |
| Shows advanced ICT skill for the capstone (15) | 5 | 1 | 2 |
| Cost and licences for a small office (15) | 4 | 2 | 3 |
| Delivery risk in 13 weeks (10) | 3 | 4 | 4 |
| **Weighted total** | **4.65** | **2.35** | **2.60** |

**Decision.** Build new. **Consequences.** Delivery risk is the custom build's weak point, so tests run in CI from the start (137 API and 11 UI tests passing on 29 November) and scope is frozen (R6).

## ADR-002 MongoDB with references between collections (accepted)

Options: embed policies inside the family document; separate collections with references; PostgreSQL. Embedding makes "all March renewals by insurer" scan every family; PostgreSQL needs a fixed schema while the register's columns are still being cleaned. References with indexes on renewal date, insurer and family serve both the family view and cross-family reports.

## ADR-003 Insurer names: alias list confirmed by an admin (accepted)

Options: manual find-and-replace; automatic fuzzy correction; alias list with fuzzy suggestions an admin confirms. The register has 158 spellings of about 29 insurers. Automatic correction could merge two different insurers silently; manual work repeats every import. Confirmed aliases are safe and reused (Insurers screen, "Add spelling").

## ADR-004 Import with preview, never save on upload (accepted)

A one-step import would write bad rows straight into the database. The import first returns counts, unmatched names and an error report with sheet and row, and saves only after confirmation. Re-importing the same file updates by policy number instead of duplicating.

## ADR-005 Explainable rule-based lead scoring, not machine learning (accepted)

| Criterion (weight) | Rules with points | Machine learning (propensity model) |
|---|---|---|
| Staff can see why a lead scored high (30) | 5 | 2 |
| Enough labelled outcomes to train (25) | 5 | 1 (no history of sales outcomes yet) |
| Fairness can be checked factor by factor (25) | 5 | 3 |
| Accuracy once data exists (20) | 3 | 4 |
| **Weighted total** | **4.60** | **2.40** |

ML stays as future work (B24) once call outcomes have been logged for a few months.

## ADR-006 Session token in an httpOnly cookie only (accepted)

Options: server sessions; JWT in `localStorage`; JWT in an httpOnly cookie. Any injected script can read `localStorage` (OWASP HTML5 Security Cheat Sheet); server sessions need an extra store. We use an httpOnly, `SameSite=Strict` cookie with an 8-hour life.

## ADR-007 One design system for all screens (accepted, Week 5)

Navy (`#1a2d70`) and sky blue (`#3b9bd5`), Poppins headings, Inter body text, rounded white cards, Tailwind CSS. The high-fidelity prototypes (W1–W8) set the target; the built screens are restyled to match during Sprint 1 (R15).
