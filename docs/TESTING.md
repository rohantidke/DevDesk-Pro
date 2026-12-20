# DevDesk Pro — Testing Guide

## Automated Test Suites

### Backend (`server/`) — Vitest + Supertest
Located in `server/src/tests/`:
- `app.test.js` — `GET /api/v1/health`, 404 JSON fallback, malformed JSON `400` handling.
- `models.test.js` — Mongoose schema validation for `User`, `Incident`, `Comment`, `ActivityLog`, `SLA`, `Counter`, and bcrypt password verification.
- `sla.workflow.test.js` — SLA targets, due-date calculation, durations, overdue detection, workflow transitions, and `ApiError`.
- `auth.test.js` — registration, privilege-escalation prevention, duplicate email `409`, invalid input `400`, login, wrong password generic `401`, inactive user `403`, missing/invalid/expired JWT, `/me`, stateless `/logout`, and `authorize` RBAC middleware.
- `incident.test.js` — incident CRUD, sequential ID generation, SLA deadlines, assignment validation, inactive engineer rejection, priority update, valid/invalid status transitions, search, priority filter, pagination, cross-user access blocks, admin delete cascade, and 404/400 handling.
- `comment.activity.test.js` — adding/listing/editing/deleting comments, internal-note privacy for employees, ownership enforcement, `firstResponseAt` tracking, and activity timeline access control.
- `users.sla.dashboard.test.js` — self profile update, password change verification, admin user CRUD, engineer workload aggregation, self-deactivation prevention, SLA policy defaults/upsert validation, and role-specific dashboard responses.

**Run backend tests:**
```bat
cd C:\DevDesk-Pro\server
npm test
```

### Frontend (`client/`) — Vitest + React Testing Library
Located in `client/src/tests/`:
- `AuthPages.test.jsx` — `LoginPage` and `RegisterPage` validation, strength meter, submission, and API error handling.
- `RoutesAndComponents.test.jsx` — `Badges`, `ProtectedRoute`, `RoleRoute`, and `CreateIncidentPage` validation/submission.

**Run frontend tests & production build:**
```bat
cd C:\DevDesk-Pro\client
npm test
npm run build
```

## Test Execution Status Notes
- Unit/API tests use **mocked Mongoose models** and run cleanly offline without touching your MongoDB Atlas cluster.
- Record your actual terminal outputs (pass counts, date, and build result) here before final submission so every claim is backed by execution evidence.

## Manual End-to-End Checklist
1. Register an employee account on `/register` and confirm role is `employee`.
2. Create an incident on `/incidents/new` and verify an `INC-YYYY-0001` ID and SLA deadline are generated.
3. Log in as an **Admin**, assign an active **Engineer** on the incident details page, and confirm status updates to `assigned`.
4. Log in as the **Engineer**, post an internal note, transition status `assigned` → `in_progress` → `resolved` with resolution notes.
5. Confirm the **Employee** sees the resolution and public replies but **cannot** see the internal note.
6. Confirm dashboard charts and KPI cards reflect real database counts across all three roles.
