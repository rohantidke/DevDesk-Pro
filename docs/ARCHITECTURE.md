# DevDesk Pro — Architecture Overview

DevDesk Pro follows a modular **MERN** architecture separating the React SPA client, Express 5 REST API server, and MongoDB Atlas database.

```mermaid
flowchart LR
  User["Browser (Admin / Engineer / Employee)"] --> Client["React + Vite + Tailwind (Vercel)"]
  Client -->|"HTTPS JSON + Bearer JWT"| API["Express 5 API (Render)"]
  API --> MW["Helmet, CORS, Rate Limit, Auth, RBAC, Zod"]
  MW --> Ctrl["Controllers"]
  Ctrl --> Svc["Services (Business Logic, SLA, Workflow)"]
  Svc --> Models["Mongoose 8 Models"]
  Models --> DB["MongoDB Atlas"]
```

## Backend Layering (`server/src/`)
- **`config/`**: Database connection (`db.js`) using Mongoose 8.
- **`models/`**: `User`, `Incident`, `Comment`, `ActivityLog`, `SLA`, `Counter`.
- **`validators/`**: Zod v3 schemas validating body, params, and query inputs (Express 5 read-only `req.query` handled via `req.validatedQuery`).
- **`middleware/`**: `authenticate` (JWT Bearer verification + active user check), `authorize(...roles)` (RBAC), and `validate` (Zod).
- **`services/`**: Pure business logic, sequential `INC-YYYY-0001` ID generation, dynamic SLA calculation, workflow transitions, comments, activity logging, and MongoDB aggregations.
- **`controllers/`**: Thin HTTP handlers delegating to services and returning standardized `{ success, message, data, meta? }` responses.
- **`routes/`**: Route definitions grouped under `/api/v1/{health,auth,users,incidents,comments,sla,dashboard}`.
- **`utils/`**: Shared domain constants, `ApiError`, `apiResponse`, `jwt`, `sla`, and `workflow` helpers.

## Frontend Layering (`client/src/`)
- **`services/`**: Reusable Axios client (`api.js`) with Bearer token injection and `401` session handling, plus domain service modules.
- **`context/`**: `AuthContext` managing session bootstrap (`/auth/me`), login, register, and logout.
- **`routes/`**: `ProtectedRoute` and `RoleRoute` enforcing client-side navigation rules (backed by strict server-side authorization).
- **`layouts/`**: `AuthLayout` and responsive `DashboardLayout` (sidebar, mobile drawer, top navbar).
- **`components/common/`**: Reusable badges, stat cards, loading/empty/error states, confirmation modal, and pagination.
- **`pages/`**: Live API-connected screens for dashboards (Recharts), incident management, comments/activity, SLA policies, user administration, and profile settings.

## Key Design Decisions
- **Sequential Ticket IDs:** Atomic `Counter.findByIdAndUpdate` with `$inc` prevents duplicate `INC-YYYY-0001` IDs under concurrent requests.
- **Role-Scoped Queries:** Employees only see their own reported incidents; engineers only see assigned incidents; admins see all incidents. Internal comments are filtered out server-side for employees.
- **Password Security:** `bcrypt` hashing (cost 12) in a Mongoose 8 async `pre('save')` hook; `password` excluded via `select: false` and `toJSON`/`toObject` transforms.
- **Fail-Closed Error Handling:** Production/non-development environments never leak `5xx` error messages or stack traces.
