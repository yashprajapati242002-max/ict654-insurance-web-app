# Accessibility audit and usability review (Week 5)

## 1. Automated audit (axe-core 4.10, WCAG 2.2 A and AA rules)

Run on 29 November 2026 against the eight screens in [wireframes.md](wireframes.md), on the fake register, logged in as owner. Numbers are affected elements.

| Screen | Critical | Serious | Rules failed |
|---|---|---|---|
| W1 Login | 0 | 0 | none |
| W2 Dashboard | 0 | 14 | colour contrast (7), chart SVG without text alternative (7) |
| W3 My Desk | 2 | 6 | form field without label (2), colour contrast (6) |
| W4 Renewals | 522 | 36 | status drop-down without accessible name (522, one per renewal card), colour contrast (36) |
| W5 Groups | 50 | 15 | icon-only buttons without a name (50), colour contrast (15) |
| W6 Commission | 9 | 21 | icon-only buttons (8), drop-down without name (1), colour contrast (21) |
| W7 Leads (new) | 0 | 1 | sidebar "Admin Panel" caption contrast, shared with every page |
| W8 Import (new) | 0 | 1 | same shared caption |

The first audit of our new Leads and Import pages found 5 unnamed drop-downs and 17 low-contrast elements. We fixed them the same day (labels linked to fields, `aria-label` on filters, darker greys and badge colours), and the re-run above shows only the shared sidebar caption left.

### Fix plan for the existing screens (task 5.4, story B19)

| Issue | Fix | Effort |
|---|---|---|
| Unnamed status drop-down on each renewal card | `aria-label="Renewal status for {name}"` in the card component, one change fixes all 522 | Small |
| Icon-only buttons (edit, delete, open) | `aria-label` plus a visible tooltip | Small |
| Grey text `#9ca3af` on white (2.5:1) | Use `gray-500`/`gray-600` for any text; keep `gray-400` for borders | Small, theme-wide |
| Charts without text | `role="img"` with an `aria-label` summary and a data table toggle | Medium |
| Unlabelled fields on My Desk | Link `<label htmlFor>` to inputs | Small |

Target: 0 critical and 0 serious on all eight screens, and Lighthouse accessibility 90+ (B19).

## 2. Heuristic usability review (Nielsen's 10 heuristics)

Reviewed by walking the two user flows (work a renewal, follow up a lead) on the real screens. Severity 0 to 4 (4 = must fix before UAT).

| Heuristic | Finding | Screen | Severity | Change |
|---|---|---|---|---|
| Visibility of system status | Renewal card shows days left and status together | W4 | 0 (good) | Keep |
| Match with the real world | Some labels came from the original market (GCV, lakh amounts) | W4, W6 | 3 | Replaced with Australian terms and $K/$M (done this week) |
| User control and freedom | Import saved rows immediately, no undo | Renewals import | 4 | Preview before saving (W8) |
| Consistency and standards | Same urgency colours on dashboard, desk and renewals | W2–W4 | 0 (good) | Keep |
| Error prevention | A lead could be called without consent | Cross-Sell | 4 | Consent check and warning in W7 |
| Recognition rather than recall | Score number with no reason | W7 draft | 3 | "Why 72?" factor list |
| Flexibility and efficiency | Keyboard shortcuts absent; WhatsApp and call buttons good | W4 | 1 | Later |
| Aesthetic and minimalist design | Renewal card has 9 action buttons | W4 | 2 | Group into a "More" menu (Sprint 2) |
| Help users recover from errors | Failed upload says only "failed" | Documents | 2 | Show the reason and a retry |
| Help and documentation | No help text for commission types | W6 | 1 | Tooltip per type |

Next step: a short think-aloud test with two staff from the client on fake data during UAT (5.7).
