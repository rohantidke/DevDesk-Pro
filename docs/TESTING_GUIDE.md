# DevDesk Pro — Testing Guide

This guide consolidates all automated and manual verification commands for DevDesk Pro.

## 1. Backend Tests (`server/`)
Run inside `C:\DevDesk-Pro\server`:
```bat
npm test
```
Test suites (`server/src/tests/`):
- `app.test.js` — liveness, DB readiness (`503` when disconnected), `X-Request-Id`, 404 JSON, malformed JSON `400`.
- `models.test.js` — schema validation & bcrypt `comparePassword` for all core models.
- `sla.workflow.test.js` — SLA calculations, overdue checks, workflow transitions, `ApiError`.
- `auth.test.js` — register, duplicate email, validation, login, generic `401`, inactive user `403`, JWT errors, `/me`, stateless `/logout`, `authorize` RBAC.
- `incident.test.js` — CRUD, sequential ID, assignment, inactive engineer rejection, priority/SLA recalculation, valid/invalid status transitions, search, filters, pagination, `ObjectId` casting in priority-sort aggregation, cross-user RBAC blocks, admin delete cascade.
- `comment.activity.test.js` — comments, internal-note privacy, `firstResponseAt`, edit/delete ownership, activity timeline access control.
- `notification.test.js` — list, unread count, mark read (ownership check), mark all read, stakeholder filtering.
- `users.sla.dashboard.test.js` — profile/password updates, admin user management, engineer workload, self-lockout guard, SLA policies, role-scoped dashboard aggregations.

## 2. Frontend Tests & Production Build (`client/`)
Run inside `C:\DevDesk-Pro\client`:
```bat
npm test
npm run build
```
Test suites (`client/src/tests/`):
- `AuthPages.test.jsx` — `LoginPage` & `RegisterPage` validation, strength meter, submission, errors.
- `RoutesAndComponents.test.jsx` — badges, `ProtectedRoute`, `RoleRoute`, `CreateIncidentPage`.
- `NotificationsAndAccess.test.jsx` — `NotificationsPage` & `AccessDeniedPage`.

## 3. Manual End-to-End Verification
1. Register an employee at `/register` and create an incident at `/incidents/new`.
2. Promote an admin (`cd server && node src/scripts/promoteAdmin.js <email>`), log in, and create an active engineer under **Users & Team**.
3. Open the incident as Admin, assign the engineer, confirm status changes to `assigned`.
4. Log in as Engineer, check bell badge, post an **internal note** + public reply, resolve the ticket with resolution notes.
5. Log in as Employee, confirm internal note is **hidden** while public reply & resolution are visible.
6. Verify Admin **Dashboard** and **Analytics** reflect real counts (SLA compliance, category & engineer workload charts).
7. Toggle Light/Dark mode and collapse/expand sidebar on desktop & mobile widths.
8. See `docs/POSTMAN_COLLECTION.json` for API-level manual testing.
