# OWASP Top 10:2025 Security Mapping

## Scope

This is the Phase 1 application security mapping for VietOrder LAN-first and future SaaS modes. It documents required controls and tests before backend implementation.

## A01 Broken Access Control

Controls:

- Enforce RBAC.
- Enforce `organization_id` and `branch_id` on every query.
- Verify object-level authorization for every resource ID.
- Deny by default.
- Do not trust hidden frontend fields.
- Settings are owner-only unless explicitly delegated.

Required tests:

- Branch owner cannot access headquarters-only settings.
- Staff cannot access settings.
- Kitchen can access only kitchen board.
- Branch A user cannot read Branch B orders.
- User cannot access another organization.

## A02 Security Misconfiguration

Controls:

- Secure defaults.
- No debug endpoints in production.
- Strict CORS.
- Security headers.
- No stack traces to clients.
- Environment validation at startup.
- Separate LAN development config from SaaS production config.

Required tests:

- Production config rejects missing session secret.
- Authenticated API rejects wildcard origin.
- Unknown errors return generic responses.

## A03 Software Supply Chain Failures

Controls:

- Keep `package-lock.json`.
- Run `npm audit --audit-level=moderate`.
- Document dependency update process.
- Avoid abandoned packages.
- Review install scripts.
- Future SBOM.

Required tests:

- CI or release checklist runs audit.
- Dependencies are reviewed before major upgrades.

## A04 Cryptographic Failures

Controls:

- HTTPS in SaaS production.
- Secure cookies.
- Password hashing with argon2 or bcrypt.
- Secrets stay server-side.
- Do not log passwords, session secrets, payment credentials, or integration credentials.
- Strong random session secrets.
- Document LAN HTTP limitations.

Required tests:

- Passwords are never stored plaintext.
- API responses do not include secret fields.

## A05 Injection

Controls:

- ORM parameterized queries.
- Zod validation.
- Avoid raw SQL.
- Escape CSV exports.
- Sanitize logs against log injection.
- Do not construct shell commands from user input.

Required tests:

- Validation rejects unexpected field types.
- CSV export safely escapes values beginning with `=`, `+`, `-`, and `@`.

## A06 Insecure Design

Controls:

- Threat model order, checkout, QR menu, offline sync, admin flows.
- Server-side order state machine.
- Idempotency keys for offline and retry-prone writes.
- Do not trust frontend sequencing.
- QR submission anti-abuse controls.

Required tests:

- Duplicate idempotency key does not create duplicate order.
- Invalid state transition is rejected.
- QR order rate limit is enforced.

## A07 Authentication Failures

Controls:

- Secure password hashing.
- Login rate limit.
- Generic login failure response.
- Session expiration.
- Session rotation on login.
- Session revocation design.
- Optional MFA for owner and manager.

Required tests:

- Login brute force throttling.
- Disabled user cannot log in.
- Logout invalidates session.

## A08 Software or Data Integrity Failures

Controls:

- Database migrations.
- Protected update and deployment pipeline.
- Do not execute untrusted code.
- Verify third-party webhook signatures/secrets.
- Avoid unsafe deserialization.

Required tests:

- Unsigned webhook rejected.
- Migration applied in a controlled step.

## A09 Security Logging and Alerting Failures

Controls:

- Audit logs for important write actions.
- Security logs for failed auth, denied access, rate limit, webhook failures.
- Include `request_id`.
- Do not log passwords or secrets.
- Future alerting for repeated failures.

Required tests:

- Cancel/void creates audit log.
- Authorization denial is logged without sensitive payload.

## A10 Mishandling of Exceptional Conditions

Controls:

- Generic error responses.
- No stack trace leaks.
- Graceful fallback for API, database, realtime, and print failures.
- Transaction rollback.
- Central error handler.
- UI shows actionable but non-sensitive errors.

Required tests:

- Database error returns generic `500`.
- Print failure does not delete print job.
- Notification failure does not fail order creation.

