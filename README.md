# DevDesk Pro

Enterprise IT Service Management (ITSM) platform built with the **MERN** stack (MongoDB Atlas, Express 5, React 18, Vite, Tailwind CSS v4, Node.js). Designed with a cohesive **Pure White Enterprise** light UI across every page, layout, modal, and chart.

## Problem Statement
Organizations often track IT incidents across scattered emails and chat threads, losing visibility into ownership, priority, SLA deadlines, and resolution history. DevDesk Pro centralizes the full incident lifecycle with role-based access control, live SLA tracking, internal collaboration notes, in-app notifications, analytics exports, and auditable timelines.

## Key Features
- **Authentication & RBAC:** `bcrypt` password hashing (cost 12), JWT Bearer auth, Zod validation, Helmet, fail-closed production CORS, request IDs, rate limiting, and 3 roles (`admin`, `engineer`, `employee`). Public registration always assigns `employee`.
- **Incident Management:** Atomic sequential IDs (`INC-YYYY-0001`), full CRUD, active-engineer assignment, priority updates with automatic SLA deadline recalculation, validated workflow status transitions (`open`, `assigned`, `in_progress`, `pending`, `resolved`, `closed`), search, multi-facet filters (including date range), ranked priority sorting, URL-synced filters/sorting, and pagination.
- **Comments & Activity Timeline:** Chronological comments with staff-only internal notes (`isInternal`), inline comment editing, ownership checks, `firstResponseAt` tracking, and immutable activity history (`previousValue` / `newValue`).
- **SLA Policies & Monitoring:** Default targets (`critical`: 1h/4h, `high`: 2h/8h, `medium`: 4h/24h, `low`: 8h/72h) with admin-configurable overrides, inline range validation, live `on_track` / `at_risk` / `breached` / `met` status, and an overdue/at-risk attention queue.
- **In-App Notifications & Preferences:** Bell popover + dedicated `/notifications` center with category icons (including SLA alerts), unread filter, mark read / mark all read, ownership checks, and MongoDB-persisted per-event user notification preferences enforced before creating alerts.
- **Role-Specific Dashboards & Analytics:** Live MongoDB aggregation KPIs and Recharts visualizations for Admins, Engineers, and Employees. Dedicated **Reports & Analytics** (`/analytics`) adds multi-facet filtering (`Date Range`, `Department`, `Priority`, `Status`), **CSV export**, and **Print / PDF** output.
- **User Management & Profile/Settings:** Admin directory with search, department/role/status filters, detail drawer, create/edit modals, and self-lockout protection. Redesigned **Profile & Settings** (`/profile`) features initials avatar, account info, validated editing, password change with strength meter and confirmation dialog, notification preference switches, and workspace sidebar layout preference.
- **Pure White Enterprise Design:** Unified `#FFFFFF` canvas/sidebar/header/cards, `#F8FAFC` subtle surfaces, `#E2E8F0` borders, `#0F172A` / `#64748B` typography, `#2563EB` primary blue, `#EFF6FF` active/hover states, and responsive mobile drawer navigation.

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS v4, React Router 6, Axios, Recharts, Lucide React, `react-hot-toast`
- **Backend:** Node.js (ESM), Express 5, Mongoose 8, Zod 3, JWT, bcrypt, Helmet, CORS, Morgan, `express-rate-limit`
- **Database:** MongoDB Atlas
- **Testing:** Vitest, Supertest, React Testing Library
- **Deployment:** Vercel (frontend), Render (backend), MongoDB Atlas (database)

## Application Architecture
```text
DevDesk-Pro/
├── client/                  # React 18 + Vite 6 + Tailwind v4 frontend
│   └── src/
│       ├── components/      # common/, ui/, incidents/ reusable components
│       ├── context/         # AuthContext, ThemeContext
│       ├── layouts/         # AuthLayout, DashboardLayout
│       ├── pages/           # Login, Register, Dashboard, Incidents, Users, SLA, Notifications, Analytics, Profile
│       ├── routes/          # ProtectedRoute, RoleRoute
│       ├── services/        # Axios API client & domain services
│       ├── tests/           # Vitest + React Testing Library suites (5 files)
│       └── utils/           # Formatters, labels, SLA/strength helpers
├── server/                  # Express 5 + Mongoose 8 REST API (ESM)
│   └── src/
│       ├── config/          # MongoDB connection & env validation
│       ├── controllers/     # Thin HTTP handlers
│       ├── middleware/      # Auth, RBAC, Zod validation
│       ├── models/          # User, Incident, Comment, ActivityLog, SLA, Notification, Counter
│       ├── routes/          # Versioned /api/v1 routers
│       ├── scripts/         # promoteAdmin.js CLI helper
│       ├── services/        # Business logic & MongoDB aggregations
│       ├── tests/           # Vitest + Supertest suites (8 files)
│       ├── utils/           # Constants, ApiError, apiResponse, JWT, SLA, workflow
│       └── validators/      # Zod request schemas
├── docs/                    # Architecture, API, Testing, Security, UI/UX Review, Code0 evidence
├── render.yaml              # Render backend blueprint
└── .gitignore
```

## Setup & Local Development

### 1. Environment Variables
**Backend (`server/.env`):** copy from `server/.env.example`:
```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/devdesk-pro?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
JWT_SECRET=<long-random-secret>
JWT_EXPIRES_IN=1d
```

**Frontend (`client/.env`):** copy from `client/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```

### 2. Install & Run Backend
```bat
cd /d C:\DevDesk-Pro\server
npm install
npm run dev
```

### 3. Install & Run Frontend
```bat
cd /d C:\DevDesk-Pro\client
npm install
npm run dev
```
Open `http://localhost:5173`.

### 4. Promote an Admin Account (Optional CLI Helper)
Register an account through `/register`, then promote it locally without hardcoded passwords:
```bat
cd /d C:\DevDesk-Pro\server
node src/scripts/promoteAdmin.js your-registered-email@company.com
```

### 5. Run Tests & Production Build
```bat
cd /d C:\DevDesk-Pro\server && npm test
```
```bat
cd /d C:\DevDesk-Pro\client && npm test && npm run build
```

## Verified Test & Build Results
Executed locally on `2026-12-20`:
- **Backend (`server: npm test`):** **8/8 test files passed — 85/85 tests passed** (`3.41s`)
  - `models.test.js` (11), `sla.workflow.test.js` (9), `app.test.js` (4), `notification.test.js` (7), `comment.activity.test.js` (8), `auth.test.js` (15), `users.sla.dashboard.test.js` (13), `incident.test.js` (18)
- **Frontend (`client: npm test`):** **5/5 test files passed — 29/29 tests passed** (`9.80s`)
  - `AuthPages.test.jsx` (11), `ProfilePage.test.jsx` (6), `RoutesAndComponents.test.jsx` (6), `DashboardLayout.test.jsx` (3), `NotificationsAndAccess.test.jsx` (3)
- **Production Build (`client: npm run build`):** **Passed** (`2,121` modules transformed in `5.54s`, lazy-loaded `DashboardPage`, `AnalyticsPage`, and chart chunks)
- **Total:** **114 / 114 automated tests passed (13 / 13 suites)**

## AI Development Experience (Code0)
DevDesk Pro was built with the **Code0 VS Code Extension (`frigga.code0` / CodeZero)** used for architecture reviews, security inspection, database schema audits, and test validation — with every finding independently verified in VS Code and automated tests:

1. **Initial Backend Architecture Review** — Verified `server/package.json` (Express 5, Mongoose 8, Zod, JWT, bcrypt) and designed the MVC folder layout (`config / models / controllers / services / routes / middleware / validators / utils / tests`). *(Evidence: `docs/code0-evidence/prompt-submitted.png.png`, `code0-response.png.png`)*
2. **Backend Foundation & Security Review** — Code0 identified three real production risks: permissive `CLIENT_URL` CORS fallback in production, error stack exposure outside production, and unbounded `server.close()` shutdown waits. All three were fixed in `server/src/app.js` and `server/src/server.js`, and verified with Vitest + Supertest. *(Evidence: `05-code0-backend-review-prompt.png.png`, `06-code0-backend-review-response.png.png`, `07-backend-tests-passed.png.png`)*
3. **Full-Stack Repository Architecture Analysis** — Read-only analysis mapping frontend, backend, API flow, and auth design while skipping `.env` and `node_modules/`. *(Evidence: `architectureanalysis.png.png`)*
4. **Mongoose Models & MongoDB Review** — Flagged update-query validation bypass risks (e.g., `findByIdAndUpdate`). Verified write paths use validated `doc.save()` calls and confirmed schema constraints via `models.test.js` (`11/11` passed). *(Evidence: `databasereview.png`)*

Full logs: [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md) · [docs/code0-evidence/code0-activity-report.md](docs/code0-evidence/code0-activity-report.md)

## Known Limitations
- **Stateless JWT logout:** Signing out removes the bearer token from browser storage; no server-side token revocation store is configured.
- **In-app notifications only:** Persisted in MongoDB and filtered by user preferences; external email/SMS delivery is not configured.
- **Calendar-hour SLA calculations (UTC):** Business hours, holiday calendars, and scheduled breach cron notifications are not implemented.
- **No file attachments or standalone Departments CRUD API:** Intentionally omitted rather than adding non-functional controls.

## Documentation
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Final UI/UX Review](docs/FINAL_UI_UX_REVIEW.md)
- [Final Testing Report](docs/FINAL_TESTING_REPORT.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Postman Collection](docs/POSTMAN_COLLECTION.json)

## Screenshots & Live Demo
- **Live Frontend:** *(add Vercel URL after deployment)*
- **Live API Health:** *(add Render URL `/api/v1/health` after deployment)*

### Application Screenshots
#### Login Experience
![DevDesk Pro Login](docs/screenshots/01-login.png)

#### Admin Dashboard
![DevDesk Pro Admin Dashboard](docs/screenshots/02-admin-dashboard.png.png)

#### Incident Management & Filters
![DevDesk Pro Incidents and Filters](docs/screenshots/03-incidentandfilter.png)

#### Incident Details, SLA & Collaboration
![DevDesk Pro Incident Details](docs/screenshots/incidentdetail.png)

#### Reports & Analytics
![DevDesk Pro Reports and Analytics](docs/screenshots/anlyticsandreport.png)

#### Profile & Settings
![DevDesk Pro Profile and Settings](docs/screenshots/profilesetting.png)
