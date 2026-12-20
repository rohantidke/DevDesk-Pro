# DevDesk Pro — API Inventory & Test Report

Base URL: `/api/v1`

> **Execution Honesty Note:** Automated checks could **not** execute inside this assistant session because the session's configured working directory (`c:\Rohan\DevDesk-Pro`) does not exist while the repository lives at `C:\DevDesk-Pro`. Statuses marked **Pending local run** have automated tests written in `server/src/tests/` and must be verified with `cd C:\DevDesk-Pro\server && npm test`.

| Method | Endpoint | Auth / Role | Automated Test File | Status |
|---|---|---|---|---|
| `GET` | `/health` | Public | `app.test.js` | Pending local run |
| `GET` | `/health/ready` | Public | `app.test.js` | Pending local run |
| `POST` | `/auth/register` | Public (rate-limited) | `auth.test.js` | Pending local run |
| `POST` | `/auth/login` | Public (rate-limited) | `auth.test.js` | Pending local run |
| `GET` | `/auth/me` | Bearer JWT | `auth.test.js` | Pending local run |
| `POST` | `/auth/logout` | Bearer JWT | `auth.test.js` | Pending local run |
| `POST` | `/incidents` | Authenticated | `incident.test.js` | Pending local run |
| `GET` | `/incidents` | Authenticated (role-scoped) | `incident.test.js` | Pending local run |
| `GET` | `/incidents/:id` | Authenticated (ownership/role) | `incident.test.js` | Pending local run |
| `PATCH` | `/incidents/:id` | Authenticated (role-field scoped) | `incident.test.js` | Pending local run |
| `DELETE` | `/incidents/:id` | `admin` | `incident.test.js` | Pending local run |
| `PATCH` | `/incidents/:id/assign` | `admin` | `incident.test.js` | Pending local run |
| `PATCH` | `/incidents/:id/priority` | `admin`, assigned `engineer` | `incident.test.js` | Pending local run |
| `PATCH` | `/incidents/:id/status` | Authenticated (workflow + role) | `incident.test.js` | Pending local run |
| `POST` | `/incidents/:id/comments` | Read access (no internal for `employee`) | `comment.activity.test.js` | Pending local run |
| `GET` | `/incidents/:id/comments` | Read access (hides internal from `employee`) | `comment.activity.test.js` | Pending local run |
| `GET` | `/incidents/:id/activity` | Read access | `comment.activity.test.js` | Pending local run |
| `PATCH` | `/comments/:commentId` | Author or `admin` | `comment.activity.test.js` | Pending local run |
| `DELETE` | `/comments/:commentId` | Author or `admin` | `comment.activity.test.js` | Pending local run |
| `GET` | `/notifications` | Authenticated (own only) | `notification.test.js` | Pending local run |
| `GET` | `/notifications/unread-count` | Authenticated (own only) | `notification.test.js` | Pending local run |
| `PATCH` | `/notifications/read-all` | Authenticated (own only) | `notification.test.js` | Pending local run |
| `PATCH` | `/notifications/:id/read` | Recipient only | `notification.test.js` | Pending local run |
| `PATCH` | `/users/me` | Authenticated | `users.sla.dashboard.test.js` | Pending local run |
| `PATCH` | `/users/me/password` | Authenticated | `users.sla.dashboard.test.js` | Pending local run |
| `GET` | `/users/engineers` | `admin` | `users.sla.dashboard.test.js` | Pending local run |
| `GET` | `/users` | `admin` | `users.sla.dashboard.test.js` | Pending local run |
| `POST` | `/users` | `admin` | `users.sla.dashboard.test.js` | Pending local run |
| `PATCH` | `/users/:id` | `admin` | `users.sla.dashboard.test.js` | Pending local run |
| `GET` | `/sla` | Authenticated | `users.sla.dashboard.test.js` | Pending local run |
| `PUT` | `/sla/:priority` | `admin` | `users.sla.dashboard.test.js` | Pending local run |
| `GET` | `/dashboard` | Authenticated (role-scoped) | `users.sla.dashboard.test.js` | Pending local run |
