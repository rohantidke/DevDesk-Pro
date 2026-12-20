# DevDesk Pro — API Documentation

Base URL (local development): `http://localhost:5000/api/v1`

---

## Health

### `GET /api/v1/health`
Public availability check.

**Response `200 OK`:**
```json
{
  "name": "DevDesk Pro API",
  "status": "ok",
  "timestamp": "2026-12-19T18:00:00.000Z"
}
```

---

## Authentication & RBAC (`/api/v1/auth`)

### Security & JWT Notes
- Authentication uses signed **JWT Bearer tokens** sent via:
  ```http
  Authorization: Bearer <token>
  ```
- Secrets and expiry are loaded from `JWT_SECRET` and `JWT_EXPIRES_IN` (default `1d`).
- **Stateless JWT Logout Limitation:** This backend does **not** maintain a server-side token blacklist/revocation store. Calling `POST /api/v1/auth/logout` instructs the client to discard the token, **but any previously issued token remains valid until its expiration timestamp**. If immediate server-side revocation is required in production, add a Redis/MongoDB token revocation list or short-lived access tokens with rotating refresh tokens.
- Public registration **always** assigns the `employee` role and `isActive: true`; any client-supplied `role` or `isActive` values are ignored.

### Role Permission Matrix

| Capability | `employee` | `engineer` | `admin` |
|---|:---:|:---:|:---:|
| Register publicly (gets `employee` role) | Yes | — | — |
| Login / View own profile (`/auth/me`) | Yes | Yes | Yes |
| Access `authorize('admin')` endpoints | No (`403`) | No (`403`) | Yes |
| Access `authorize('admin', 'engineer')` endpoints | No (`403`) | Yes | Yes |
| Access deactivated account | No (`403`) | No (`403`) | No (`403`) |

---

### `POST /api/v1/auth/register`
Creates a new `employee` account.

**Request Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane.doe@company.com",
  "password": "Password123",
  "department": "Engineering"
}
```

**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Registration successful.",
  "data": {
    "token": "<jwt-token>",
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Jane Doe",
      "email": "jane.doe@company.com",
      "role": "employee",
      "department": "Engineering",
      "jobTitle": "",
      "isActive": true,
      "lastLoginAt": null,
      "createdAt": "2026-12-19T18:00:00.000Z",
      "updatedAt": "2026-12-19T18:00:00.000Z"
    }
  }
}
```

**Errors:** `400` validation failure (`errors` array), `409` duplicate email, `429` rate limit exceeded.

---

### `POST /api/v1/auth/login`
Authenticates an active user and returns a signed JWT.

**Request Body:**
```json
{
  "email": "jane.doe@company.com",
  "password": "Password123"
}
```

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "token": "<jwt-token>",
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Jane Doe",
      "email": "jane.doe@company.com",
      "role": "employee",
      "department": "Engineering",
      "isActive": true
    }
  }
}
```

**Errors:** `400` validation failure, `401` invalid email or password (generic message), `403` deactivated account, `429` rate limit exceeded.

---

### `GET /api/v1/auth/me`
Requires `Authorization: Bearer <token>`. Returns the authenticated user's safe profile.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Current user fetched successfully.",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Jane Doe",
      "email": "jane.doe@company.com",
      "role": "employee",
      "department": "Engineering",
      "isActive": true
    }
  }
}
```

**Errors:** `401` missing/invalid/expired token or deleted user, `403` deactivated account.

---

### `POST /api/v1/auth/logout`
Requires `Authorization: Bearer <token>`. Acknowledges logout for stateless JWT authentication.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Logout acknowledged. Because authentication uses stateless JWTs without server-side revocation, please discard the token on the client; it remains valid until it expires.",
  "data": null
}
```

---

## Incident Management (`/api/v1/incidents`)

All endpoints require `Authorization: Bearer <token>`.

### Authorization Matrix

| Action | Endpoint | `employee` | `engineer` | `admin` |
|---|---|:---:|:---:|:---:|
| Create incident | `POST /incidents` | Yes (self as reporter) | Yes (self as reporter) | Yes (self as reporter) |
| List incidents | `GET /incidents` | Own reported only | Assigned to self only | All incidents |
| Get incident details | `GET /incidents/:id` | Own reported only | Assigned to self only | Any |
| Update incident | `PATCH /incidents/:id` | Own while `open` (`title`, `description`, `category`, `department`) | Assigned (`resolution`) | Any allowed field |
| Assign engineer | `PATCH /incidents/:id/assign` | No (`403`) | No (`403`) | Yes (active `engineer` only) |
| Change priority | `PATCH /incidents/:id/priority` | No (`403`) | Assigned only | Any |
| Change status | `PATCH /incidents/:id/status` | Own: confirm close or reopen resolved/closed | Assigned: valid workflow transitions | Any valid workflow transition |
| Delete incident | `DELETE /incidents/:id` | No (`403`) | No (`403`) | Yes (cascades comments & logs) |

### Query Parameters for `GET /api/v1/incidents`
- `search` — case-insensitive match on `incidentId` or `title` (regex-escaped)
- `status` — `open`, `assigned`, `in_progress`, `pending`, `resolved`, `closed`
- `priority` — `low`, `medium`, `high`, `critical`
- `category` — valid category enum
- `department` — case-insensitive exact match
- `assignedEngineer` / `reporter` — ObjectId filters (Admin only)
- `sortBy` — `createdAt` (default) or `priority` (ranked `low < medium < high < critical`)
- `sortOrder` — `asc` or `desc` (default)
- `page` (default `1`), `limit` (default `10`, max `100`)

Returns `meta.pagination`: `{ total, page, totalPages, limit }`.

---

## Comments & Activity Logs

All endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `POST` | `/api/v1/incidents/:id/comments` | Users with incident read access | Employees cannot set `isInternal: true` (`403`). Updates `firstResponseAt` on first staff reply. Logs `comment_added`. |
| `GET` | `/api/v1/incidents/:id/comments` | Users with incident read access | Chronological (`createdAt` ascending). Hides `isInternal: true` notes from employees. |
| `PATCH` | `/api/v1/comments/:commentId` | Comment author or `admin` | Sets `editedAt` and logs `comment_updated`. |
| `DELETE` | `/api/v1/comments/:commentId` | Comment author or `admin` | Logs `comment_deleted`. |
| `GET` | `/api/v1/incidents/:id/activity` | Users with incident read access | Query `?order=asc\|desc` (default `desc`). |

---

## User Management & Profile (`/api/v1/users`)

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `PATCH` | `/api/v1/users/me` | Authenticated | Updates own `name`, `department`, `jobTitle` only. |
| `PATCH` | `/api/v1/users/me/password` | Authenticated | Verifies `currentPassword` and hashes `newPassword`. |
| `GET` | `/api/v1/users/engineers` | `admin` | Active engineers with `activeIncidentCount` workload. |
| `GET` | `/api/v1/users` | `admin` | Supports `search`, `role`, `isActive`, `page`, `limit`. |
| `POST` | `/api/v1/users` | `admin` | Create user with explicit `role`. |
| `PATCH` | `/api/v1/users/:id` | `admin` | Update details, role, or `isActive` (blocks self-deactivation/demotion). |

---

## SLA Policies (`/api/v1/sla`)

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/v1/sla` | Authenticated | Lists policies for all 4 priorities (merges DB overrides with defaults). |
| `PUT` | `/api/v1/sla/:priority` | `admin` | Upserts `responseTime` and `resolutionTime` (hours; `resolutionTime >= responseTime`). |

---

## Dashboards (`/api/v1/dashboard`)

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/v1/dashboard` | Authenticated | Returns role-scoped metrics, aggregations, recent incidents, and activity. |

---

## Notifications (`/api/v1/notifications`)

All endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/v1/notifications` | Authenticated | Supports `?unreadOnly=true\|false&page=1&limit=20`. Returns `notifications`, `unreadCount`, and `meta.pagination`. |
| `GET` | `/api/v1/notifications/unread-count` | Authenticated | Returns `{ unreadCount }`. |
| `PATCH` | `/api/v1/notifications/read-all` | Authenticated | Marks all unread notifications for the caller as read. |
| `PATCH` | `/api/v1/notifications/:id/read` | Authenticated (recipient only) | Marks a single notification as read (`404` if not owned by caller). |
