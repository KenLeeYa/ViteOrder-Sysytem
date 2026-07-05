# VietOrder OWASP Top 10 Security Baseline

OWASP official web Top 10 latest release is Top 10:2025. This project uses it as the 2026-ready security baseline for the POS, QR ordering, LAN sync, printer, and delivery webhook flows.

## Implemented Controls

- A01 Broken Access Control: branch data writes must match the selected branch store id; headquarters-only branch management uses a fixed headquarters store id; cross-origin data writes are blocked.
- A02 Security Misconfiguration: production server and Nginx emit CSP, frame, content-type, referrer, permissions, COOP, and CORP headers.
- A03 Software Supply Chain Failures: CI runs `npm ci`, unit tests, production build, E2E tests, and `npm audit --audit-level=moderate`.
- A04 Cryptographic Failures: passwords are stored as hashes, not plaintext; mobile payment provider secrets and webhook secrets are configured outside source control.
- A05 Injection: CSV exports neutralize formula injection; product image URLs are restricted to HTTP(S) or image data URLs; JSON bodies are parsed with size limits.
- A06 Insecure Design: customer QR ordering, POS checkout, kitchen status, branch reports, and settings are separated by role and branch boundaries.
- A07 Authentication Failures: protected routes require an active user and role; owner-only settings are enforced by UI route and store mutation guards.
- A08 Software or Data Integrity Failures: LAN sync validates branch payload structure and store id before writing data files; unsigned external webhooks are rejected by default.
- A09 Security Logging & Alerting Failures: blocked cross-origin writes, invalid data payloads, webhook failures, and rate-limit events are logged as structured security events.
- A10 Mishandling of Exceptional Conditions: API responses avoid stack traces and return bounded JSON errors; oversized bodies return 413.

## Production Notes

- Set `VIETORDER_ALLOW_UNSIGNED_WEBHOOKS=true` only for isolated local tests. Production should keep the default unsigned-webhook block.
- Put Nginx or a managed reverse proxy in front of `server.mjs` for TLS, request logging retention, backups, and WAF/rate-limit policy.
- Rotate default demo passwords before live use and keep payment provider credentials out of Git.
