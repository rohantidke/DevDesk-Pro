# DevDesk Pro

Enterprise IT Service Management (ITSM) platform built with the **MERN** stack (MongoDB Atlas, Express 5, React 18, Vite, Tailwind CSS, Node.js).

## Problem Statement
Organizations often track IT incidents across scattered emails and chat threads, losing visibility into ownership, priority, SLA deadlines, and resolution history. DevDesk Pro centralizes the full incident lifecycle with role-based access control, live SLA tracking, internal collaboration notes, and auditable timelines.

## Key Features
- **Authentication & RBAC:** Secure `bcrypt` password hashing, JWT Bearer auth, Zod validation, rate limiting, and 3 roles (`admin`, `engineer`, `employee`). Public registration always assigns `employee`.
- **Incident Management:** Atomic sequential IDs (`INC-YYYY-0001`), CRUD, engineer assignment (active engineers only), priority updates with automatic SLA deadline recalculation, validated workflow status transitions (`open`, `assigned`, `in_progress`, `pending`, `resolved`, `closed`), search, filtering, ranked priority sorting, and pagination.
- **Comments & Activity Timeline:** Chronological comments with staff-only internal notes (`isInternal`), ownership checks, `firstResponseAt` tracking, and immutable activity history (`previousValue` / `newValue`).
- **SLA Policies:** Default targets (`critical`: 1h/4h, `high`: 2h/8h, `medium`: 4h/24h, `low`: 8h/72h) with admin-configurable overrides and live `on_track` / `at_risk` / `breached` / `met` status.
- **Role-Specific Dashboards:** Live MongoDB aggregation KPIs and Recharts visualizations for Admins, Engineers, and Employees.
- **Admin User Management & Self-Service Profile:** User creation, role management, account activation/deactivation (blocks self-lockout), workload counts, profile editing, and password changes.

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS v4, React Router 6, Axios, Recharts, Lucide React, `react-hot-toast`
- **Backend:** Node.js (ESM), Express 5, Mongoose 8, Zod 3, JWT, bcrypt, Helmet, CORS, Morgan, `express-rate-limit`
- **Database:** MongoDB Atlas
- **Testing:** Vitest, Supertest, React Testing Library
- **Deployment:** Vercel (frontend), Render (backend), MongoDB Atlas (database)

## Project Structure
```text
DevDesk-Pro/
├── client/                  # React + Vite + Tailwind frontend
├── server/                  # Express 5 + Mongoose 8 REST API
│   └── src/
│       ├── config/          # MongoDB connection
│       ├── controllers/     # HTTP handlers
│       ├── middleware/      # Auth, RBAC, Zod validation
│       ├── models/          # Mongoose schemas
│       ├── routes/          # Express routers
│       ├── services/        # Business logic & aggregations
│       ├── tests/           # Vitest + Supertest suites
│       ├── utils/           # Constants, ApiError, JWT, SLA, workflow
│       └── validators/      # Zod schemas
├── docs/                    # Architecture, API, Testing, Code0, Limitations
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

### 2. Run Backend
```bat
cd server
npm install
npm run dev
```

### 3. Run Frontend
```bat
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

### 4. Run Tests & Production Build
```bat
cd server
npm test

cd ..\client
npm test
npm run build
```

## Documentation
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Testing Guide](docs/TESTING.md)
- [Code0 AI Usage Log](docs/CODE0_USAGE.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)

## Screenshots & Live Demo
- **Live Frontend:** *(add Vercel URL after deployment)*
- **Live API Health:** *(add Render URL `/api/v1/health` after deployment)*
- **Screenshots:** *(add screenshots under `docs/screenshots/` after testing)*
