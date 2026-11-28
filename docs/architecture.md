# PolicyNest architecture (Gantt 2.3)

![PolicyNest system architecture](design/architecture.png)

PolicyNest is built on the team's existing insurance office app (React + Express + MongoDB), which already runs renewals, family groups, claims, collections, commission and a public website. The capstone adapts it to an Australian intermediary and adds what the client problem needs: a safe import of the messy Excel register, explainable leads, consent and an audit trail.

Field-level schema: [database-schema.md](database-schema.md). Screens and flows: [wireframes.md](wireframes.md).

## Tiers

| Tier | Technology | Contents |
|---|---|---|
| Frontend (`frontend/`) | React 18, Vite, Tailwind CSS, React Router, Recharts, react-hot-toast | Public website (Home, Products, About, Contact) and the staff portal under `/admin` |
| Backend (`backend/src`) | Node.js, Express, Mongoose 8, multer, xlsx, node-cron, Nodemailer | REST API under `/api`: routes → controllers, middleware, background jobs |
| Database | MongoDB (local for development, Atlas Sydney for staging) | 13 existing collections and 5 new ones |
| External | SMTP email, Cloudinary file storage, AI document reading, telephony | Keys only in `.env`; switched off in the capstone unless a test key is set |

## Staff roles

| Role | Start page | Can use |
|---|---|---|
| `owner` | Dashboard | everything, including Staff and Audit log |
| `manager` | Dashboard | everything except Staff accounts |
| `renewal_employee` | My Desk | My Desk, Renewals |
| `collection_employee` | Renewals list | Groups, Customers, Documents, Collections |
| `claim_employee` | Renewals list | Customers, Documents, Claims |

Access is enforced twice: `ProtectedRoute(roles)` hides screens in the frontend, and `protect` + `authorize(...roles)` checks every API route.

## API areas

`auth` · `staff` · `customers` (incl. cross-sell) · `groups` (family groups and their documents) · `policies` (incl. Excel import, renewal pipeline and stats, renew, documents) · `policies/:id/quotations` · `claims` · `collections` · `commissions` · `contests` · `reminders` · `escalations` · `daily-logs` · `dashboard` · `contact` (public enquiry form) · `extract` (read a policy PDF) · `calls` (click-to-call).

Capstone additions: `leads`, `consents`, `insurers`, `imports` (preview and error report) and `audit`.

## Background jobs

A daily `node-cron` job checks active policies ending in the next 30 days, emails customers at 30, 15, 7, 3 and 1 days, and sends renewal staff a 2-day alert. Flags on the policy (`renewalReminderSent`, `twoDayAlertSent`) stop duplicate emails.

## Changes for the capstone

| Area | Current app | PolicyNest |
|---|---|---|
| Market | Indian insurers fixed in code, ₹, UPI, +91 numbers, April financial year | `insurers` collection of Australian brands with spelling aliases, AUD, card/BPAY/transfer, +61 numbers, July financial year |
| Product lines | health, motor_2w, motor_4w, gcv, pa, life, term | health, car, motorcycle, commercial vehicle, PA, life, home, SME |
| Excel import | one button on Renewals, saves straight away | preview first, header-based columns, insurer/product matching, +61 phone and AU date cleaning, row-level error report, safe re-import |
| Cross-Sell | four fixed lists | stored leads with owner, status, outcome and an explained 0–100 score; renewals with no owner and website enquiries become leads |
| Privacy | none | consent per channel before marketing (Spam Act 2003, DNCR); audit log of who viewed or changed a customer (APP 11) |
| Security | JWT, bcrypt, helmet | plus login lockout, rate limits, shorter token life, secrets only in `.env`, CI that blocks spreadsheets and `.env` files |
| Data | real register | only the fake Australian dataset (`ALL_DEPT_FAKE_AU.xlsx`) |

## Deployment

Staging uses free tiers and fake data only: Vercel for the frontend, Render for the API, MongoDB Atlas in the Sydney region. See [deployment.md](deployment.md).
