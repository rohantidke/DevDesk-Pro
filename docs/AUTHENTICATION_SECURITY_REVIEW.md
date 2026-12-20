# DevDesk Pro — Authentication Security Review

## 1. Existing Architecture Verified (Preserved Unchanged)

| Control | Implementation Location | Status |
|---|---|---|
| **Password Hashing** | `server/src/models/user.model.js` (`bcrypt` cost `12`, async `pre('save')`, `password` has `select: false`, stripped in `toJSON`) | Verified in source |
| **Credential Validation** | `server/src/services/auth.service.js` (`loginUser` normalizes email, checks `comparePassword`, returns generic `'Invalid email or password.'` on missing user or wrong password) | Verified in source |
| **Inactive Account Rejection** | `auth.service.js` & `auth.middleware.js` (`!user.isActive` → `403 Forbidden`) | Verified in source |
| **Privilege Escalation Prevention** | `auth.service.js` (`registerUser` forces `role: ROLES.EMPLOYEE` and `isActive: true`) | Verified in source |
| **JWT Signing & Verification** | `server/src/utils/jwt.js` + `auth.middleware.js` (Bearer header parsing, signature/expiry check, fresh MongoDB user lookup per request) | Verified in source |
| **Role-Based Authorization** | `auth.middleware.js` (`authorize(...allowedRoles)` → `401`/`403`) | Verified in source |
| **Auth Rate Limiting** | `server/src/routes/auth.routes.js` (`20` req / 15m in prod, `200` req / 15m in dev on `/login` & `/register`) | Verified in source |
| **Global Security Middleware** | `server/src/app.js` (Helmet, fail-closed prod CORS, `1mb` JSON limit, `X-Request-Id`, `5xx` error clamping in prod) | Verified in source |
| **Frontend Hygiene** | `LoginPage.jsx` (never logs credentials/tokens, never stores passwords, trims email only, leaves passwords verbatim, never trusts client role, prevents duplicate submit, hides internal backend details) | Verified in source |

## 2. Frontend Security Improvement Applied
- **`client/src/services/api.js`:** Sets a non-sensitive `sessionStorage` flag (`devdesk_session_expired = '1'`) only when a previously authenticated session receives a `401` on a non-auth endpoint, clearing the stored token and displaying a clear expiration notice on `/login`.
- **`client/src/pages/LoginPage.jsx`:** Always renders generic `'Invalid email or password.'` on `401` responses so attackers cannot infer whether an email account exists (even if an upstream error message changes).

## 3. Known Security Limitations & Recommended Next Steps
1. **Token Storage (`localStorage` Bearer JWT):**
   - Current architecture stores the JWT in `window.localStorage` (`devdesk_auth_token`) and sends it via `Authorization: Bearer`.
   - **Risk:** Vulnerable to theft if an XSS vulnerability is ever introduced.
   - **Compatible Future Improvement:** Migrate token transport to `HttpOnly; Secure; SameSite=Lax` cookies (paired with CSRF protection and keeping CORS `credentials: true`). Not silently switched here to avoid breaking existing API contracts and Postman/Supertest consumers.
2. **Stateless Logout (No Token Revocation):**
   - `POST /api/v1/auth/logout` acknowledges logout honestly without maintaining a server-side denylist; issued JWTs remain valid until expiry (`JWT_EXPIRES_IN`).
   - **Future Improvement:** Add short-lived access tokens + refresh tokens or a Redis-backed revocation list.
3. **No Password Reset Flow:**
   - Self-service forgot-password / email reset tokens are not implemented (omitted from UI rather than adding dead links).
4. **Account Enumeration Nuance:**
   - `login` returns generic `401` for unknown email and wrong password, though deactivated accounts return `403` after password verification (safe because password was already verified!). `register` returns `409` on duplicate emails (standard UX trade-off).
