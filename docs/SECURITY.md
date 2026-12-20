# DevDesk Pro — Security Review

## Controls Implemented

| Area | Control |
|---|---|
| **Password Security** | `bcrypt` hashing (cost factor `12`) via Mongoose `pre('save')` hook. `password` uses `select: false` and is stripped in `toJSON`/`toObject`. |
| **Authentication** | Signed JWTs using `JWT_SECRET` / `JWT_EXPIRES_IN` from environment variables. No hardcoded secrets. Generic `401` errors prevent account enumeration on login. |
| **Privilege Escalation Prevention** | Public `/auth/register` ignores client-supplied `role` / `isActive` and forces `employee` + `isActive: true`. Zod strips unknown keys. |
| **RBAC & IDOR Protection** | Every incident, comment, activity log, notification, SLA, and user endpoint checks ownership and role strictly server-side (`authenticate`, `authorize`, `assertReadAccess`). Employees cannot access internal comments (`isInternal: true`). |
| **Self-Lockout Protection** | Admins cannot deactivate or demote their own account via `PATCH /api/v1/users/:id`. |
| **Input Validation** | Zod v3 validates body, params (including 24-char ObjectId regex), and query strings. Express 5 read-only `req.query` is validated onto `req.validatedQuery`. |
| **NoSQL / ReDoS Safety** | User search strings are regex-escaped before `$regex` queries; MongoDB queries accept validated primitives/enums instead of raw objects. |
| **HTTP Security Headers** | `helmet()` enabled globally; `X-Powered-By` disabled. |
| **CORS** | Dynamic origin allowlist from `CLIENT_URL` (fails closed to `[]` in production if unset). |
| **Rate Limiting** | Global `/api` limiter (`100` req / 15 min) plus stricter `/api/v1/auth/{register,login}` limiter (`20` req / 15 min). `trust proxy` enabled in production (`1`) for accurate IP keying on Render. |
| **Error Handling** | Fail-closed `5xx` handler: raw error messages and stack traces are exposed only when `NODE_ENV === 'development'`. Status codes clamped to `400..599`. |
| **Secrets Hygiene** | Repo-root `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `node_modules/`, and build outputs. |

## Remaining Security Considerations & Recommendations
1. **Stateless JWT Logout:** Tokens remain valid until expiry without a server-side revocation store.
2. **Browser Token Storage:** `localStorage` JWT storage simplifies cross-origin Vercel → Render requests; migrating to `HttpOnly`, `Secure`, `SameSite` cookies with CSRF tokens is recommended for stricter XSS resilience.
3. **Health Check Rate Limiting:** `/api/v1/health` currently passes through the global `/api` limiter; consider exempting health probes if a platform polls aggressively.
4. **Dependency Audit:** `client` reported transitive `npm audit` findings during install; review non-breaking updates without blindly running `npm audit fix --force`.
5. **Pre-Push Secret Check:** Run `git ls-files server\.env client\.env` before every push to confirm no environment files are tracked.
