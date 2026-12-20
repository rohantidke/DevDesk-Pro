# DevDesk Pro — OWASP Security Audit

## OWASP Assessment Matrix

| Category | Status | Control / Finding |
|---|---|---|
| **A01 Broken Access Control** | **Mitigated** | `authenticate` + `authorize(...roles)` + `assertReadAccess()` enforced server-side on every incident, comment, activity, notification, user, and SLA endpoint. Employees cannot view internal notes (`isInternal: true`). Fixed `sortBy=priority` aggregation ID casting bug. |
| **A02 Cryptographic Failures** | **Mitigated** | `bcrypt` cost `12` hashing via Mongoose `pre('save')` hook. `password` uses `select: false` + `toJSON`/`toObject` stripping. Startup now validates `JWT_SECRET` via `config/env.js` (warns if `< 32` chars in production). |
| **A03 Injection (NoSQL / ReDoS)** | **Mitigated** | Zod validates every body/param/query as typed primitives/enums. Search inputs pass through `escapeRegex()` before `$regex`. ObjectIds validated via 24-hex regex. |
| **A04 Insecure Design** | **Mitigated** | Public `/auth/register` always forces `role: 'employee'` and `isActive: true`. Admins cannot deactivate or demote their own account. |
| **A05 Security Misconfiguration** | **Mitigated** | `helmet()` enabled, `X-Powered-By` disabled, fail-closed CORS allowlist in production (`[]` if `CLIENT_URL` unset), fail-closed `5xx` error handler (stacks only when `NODE_ENV === 'development'`), `trust proxy = 1` in production. |
| **A06 Vulnerable Components** | **Pending local check** | Run `npm audit` in both `server/` and `client/` locally. Earlier `client` install noted transitive warnings (`recharts@2` deprecation). Do **not** blindly run `npm audit fix --force`. |
| **A07 Identification & Auth Failures** | **Mitigated** | Generic `401` login messages prevent enumeration. Strict auth rate limiting in production (`20` req / 15 min on `/login` & `/register`). Inactive accounts blocked (`403`). **Limitation:** stateless JWT logout (no server blacklist). |
| **A08 Software & Data Integrity** | **Mitigated** | Atomic `Counter` for ticket IDs, Zod strips unknown keys (prevents mass assignment), CI pipeline added (`.github/workflows/ci.yml`). |
| **A09 Logging & Monitoring** | **Hardened** | `X-Request-Id` correlation headers attached to requests and `5xx` logs/errors. Passwords, tokens, and `MONGO_URI` are never logged. |
| **A10 SSRF / Uploads** | **N/A** | No arbitrary outbound URL fetching or file uploads implemented. |

## Recommended Future Hardening
1. Migrate browser JWT storage from `localStorage` to `HttpOnly`, `Secure`, `SameSite` cookies paired with CSRF protection.
2. Add short-lived access tokens + rotating refresh tokens (or a Redis revocation list) for immediate server-side logout.
3. Add explicit `npm audit` remediation review before production rollout.
