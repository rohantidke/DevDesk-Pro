# DevDesk Pro — Known Limitations & Future Improvements

1. **Stateless JWT Logout:** `POST /api/v1/auth/logout` clears the client-side token only. Without a server-side token revocation list (e.g., Redis or MongoDB blacklist) or short-lived access + rotating refresh tokens, a previously issued token remains valid until expiration.
2. **Token Storage in Browser:** The current frontend stores the JWT in `localStorage` for straightforward Bearer authentication across Vercel/Render origins. Moving to `HttpOnly`, `Secure`, `SameSite` cookies with CSRF protection is recommended for hardened enterprise deployments.
3. **Calendar-Hour SLA Calculations:** SLA targets and overdue status are calculated using elapsed **calendar hours**, not business hours/holidays/time zones.
4. **No External Notifications:** Email/Slack/Teams alerts and persisted in-app real-time WebSocket notifications are not implemented yet.
5. **No Multi-Document MongoDB Transactions:** Incident writes and activity log entries run sequentially so standalone MongoDB instances work seamlessly; a transient failure between writes could omit an activity log entry.
6. **Mocked Unit/API Tests:** Automated backend tests mock Mongoose models for speed and isolation. A dedicated MongoDB test database (or `mongodb-memory-server`) integration suite is recommended for CI/CD.
7. **No Admin Seeding Script in Repo:** Initial admin promotion is performed directly in MongoDB Atlas (no hardcoded credentials are stored in source control).
8. **Recharts v2 Deprecation Notice:** `recharts@2.15.x` works with React 18 cleanly; migrating to Recharts v3 is a future maintenance upgrade.
9. **No File Attachments or Forgot-Password Flow:** Ticket attachments and SMTP password-reset links are outside the initial scope.
