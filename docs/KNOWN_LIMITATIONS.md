# DevDesk Pro — Known Limitations & Future Improvements

1. **Stateless JWT Logout:** `POST /api/v1/auth/logout` clears the client-side token only. Without a server-side token revocation list (e.g., Redis or MongoDB blacklist) or short-lived access + rotating refresh tokens, a previously issued token remains valid until expiration.
2. **Token Storage in Browser:** The current frontend stores the JWT in `localStorage` for straightforward Bearer authentication across Vercel/Render origins. Moving to `HttpOnly`, `Secure`, `SameSite` cookies with CSRF protection is recommended for hardened enterprise deployments.
3. **Calendar-Hour SLA Calculations:** SLA targets and overdue status are calculated using elapsed **calendar hours (UTC)**, not business hours or holiday calendars.
4. **In-App Notifications Only:** Notifications are persisted in MongoDB and filtered by user preferences, **without** real-time WebSocket push or external email/Slack/SMS delivery.
5. **No Multi-Document MongoDB Transactions:** Incident writes and activity log entries run sequentially so standalone MongoDB instances work seamlessly; a transient failure between writes could omit an activity log entry.
6. **Mocked Unit/API Tests:** Automated backend tests mock Mongoose models for speed and isolation. A dedicated MongoDB test database (or `mongodb-memory-server`) integration suite is recommended for CI/CD.
7. **Manual Admin Promotion CLI:** No default admin password is hardcoded. Register a user via `/register`, then run `node src/scripts/promoteAdmin.js <email>` inside `server/` to grant the `admin` role.
8. **Recharts v2 Deprecation Notice:** `recharts@2.15.x` works cleanly with React 18; migrating to Recharts v3 is a future maintenance upgrade.
9. **Out-of-Scope Features:** File attachments, self-service password reset (`Forgot password`), `Remember me` sessions, and a standalone Departments CRUD API are intentionally omitted rather than adding non-functional controls.
10. **No ESLint Script Configured:** Automated tests and `vite build` run cleanly, though neither `package.json` includes an ESLint script yet.
