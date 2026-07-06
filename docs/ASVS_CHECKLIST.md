# OWASP ASVS 5.0.0 Baseline Checklist

## Target

- LAN-first MVP API: ASVS Level 1 baseline.
- Selected Level 2 controls for authentication, authorization, session management, access control, input validation, logging, data protection, and API security.

Status values:

- Planned
- In Progress
- Implemented
- Verified
- Deferred

| Area | Control objective | Target level | Status | Implementation file/path | Test coverage | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Architecture | Security architecture is documented | L1 | Planned | `docs/SAAS_ARCHITECTURE.md` | Documentation review | Phase 1 only |
| Authentication | Passwords are hashed with argon2 or bcrypt | L1 | Planned | Future API auth module | Future auth tests | No plaintext passwords |
| Authentication | Login rate limit | L1 | Planned | Future rate limit middleware | Future auth tests | Apply to staff login |
| Session | HTTP-only secure session cookies in SaaS mode | L1/L2 | Planned | Future session middleware | Future session tests | LAN HTTP limitation documented |
| Authorization | Organization and branch scoping on every protected request | L1 | Planned | Future authz middleware | Future authorization tests | Mandatory tenant isolation |
| Authorization | Object-level access check on every `:id` endpoint | L1 | Planned | Future repository/service layer | Future API tests | Prevent cross-branch access |
| Input validation | Write APIs use schema validation | L1 | Planned | Future API validators | Future validation tests | Zod preferred |
| Input validation | Unsupported content types rejected | L1 | Planned | Future content-type middleware | Future API tests | Return 415 |
| Error handling | No stack traces to clients | L1 | Planned | Future error handler | Future error tests | Include request_id |
| Logging | Audit logs for important writes | L1/L2 | Planned | Future audit service | Future audit tests | Payments/cancel/void/settings |
| Data protection | Sensitive fields are never returned | L1 | Planned | Future DTO serializers | Future response tests | Includes password_hash and secrets |
| Business logic | Server calculates trusted totals | L1/L2 | Planned | Future order service | Future order tests | Frontend totals ignored |
| Business logic | Server enforces order state machine | L1/L2 | Planned | Future order service | Future state tests | Prevent invalid transitions |
| API security | Body size limits and pagination | L1 | Planned | Future API middleware | Future resource tests | Prevent resource exhaustion |
| API security | Strict CORS for authenticated APIs | L1 | Planned | Future CORS config | Future config tests | No wildcard with cookies |
| Offline sync | Idempotency keys prevent duplicate orders | L1/L2 | Planned | Future idempotency service | Future sync tests | Required for retries |
| Realtime | Persist before SSE event emission | L1 | Planned | Future event service | Future realtime tests | SSE not source of truth |
| CSV export | CSV values escaped safely | L1 | Planned | Future export service | Future export tests | Prevent formula injection |
| Operations | Backup and restore runbook exists | L1 | Planned | `docs/BACKUP_DR_RUNBOOK.md` | Restore drill future | Database backup required |
| Supply chain | Dependency audit is part of release checklist | L1 | Planned | `package-lock.json`, CI future | Audit command | `npm audit --audit-level=moderate` |

