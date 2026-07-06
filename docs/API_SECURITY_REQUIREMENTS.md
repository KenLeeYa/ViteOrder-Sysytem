# API Security Requirements

## References

- OWASP API Security Top 10:2023
- OWASP Top 10:2025
- OWASP ASVS 5.0.0

## API Design

REST API first. SSE is used for realtime notifications. All writes use REST and persist to PostgreSQL before emitting events.

Required endpoint groups are defined in `docs/openapi.yaml`.

## Request Rules

- Validate every write API with Zod or equivalent schema validation.
- Enforce JSON-only content type for JSON APIs.
- Reject unsupported content types with `415`.
- Apply request body size limits.
- Use DTO allowlists to prevent mass assignment.
- Use pagination for list endpoints.
- Use date range parameters for reports.
- Do not trust frontend role, user, organization, branch, or final totals.
- Enforce order state transitions server-side.
- Use ORM parameterized queries.
- Avoid raw SQL unless necessary and reviewed.

## Error Response Model

Use consistent error responses:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "req_..."
  }
}
```

Status rules:

| Status | Meaning |
| --- | --- |
| 400 | Validation error |
| 401 | Unauthenticated |
| 403 | Forbidden |
| 404 | Not found |
| 409 | Conflict |
| 413 | Payload too large |
| 415 | Unsupported media type |
| 422 | Business rule violation |
| 429 | Rate limited |
| 500 | Generic server error |

Never leak stack traces to clients.

## Authentication

- Store only password hashes.
- Use argon2 or bcrypt.
- Prefer secure HTTP-only cookies for browser/PWA usage.
- Rotate session on login.
- Expire sessions.
- Provide session revocation design.
- Use generic login failure responses.
- Rate limit login.

Cookie requirements for SaaS production:

- HttpOnly
- Secure
- SameSite=Lax or Strict
- Short lifetime
- Rotation on login

LAN HTTP limitation:

- Secure cookies may require HTTPS.
- Document reduced protection when running HTTP inside same Wi-Fi.

## Authorization

Roles:

- OWNER
- MANAGER
- STAFF
- KITCHEN

Every protected endpoint checks:

- authenticated user
- organization scope
- branch scope
- role permission
- object-level ownership/scope

Deny by default.

## Public QR Security

Public QR order creation does not require staff login, but must use:

- branch token or table token
- rate limiting
- input validation
- anti-abuse controls
- optional order tracking token
- clear branch scoping

## Sensitive Fields Never Returned

- password_hash
- session token internals
- internal secrets
- payment provider credentials
- delivery platform credentials
- signing keys

## OWASP API Security Top 10:2023 Mapping

| Risk | VietOrder controls |
| --- | --- |
| API1 Broken Object Level Authorization | Verify every `:id` belongs to current organization and authorized branch. |
| API2 Broken Authentication | Secure sessions, password hashing, login rate limit, no tokens in URLs. |
| API3 Broken Object Property Level Authorization | DTO allowlists; clients cannot set `final_amount`, `paid_by_user_id`, role, organization, or branch unless authorized. |
| API4 Unrestricted Resource Consumption | Body limits, pagination, export limits, SSE connection limits, QR order rate limits. |
| API5 Broken Function Level Authorization | Route-level permissions for OWNER, MANAGER, STAFF, KITCHEN. |
| API6 Unrestricted Access to Sensitive Business Flows | Checkout idempotency, cancel/void authorization, daily closing authorization, QR anti-abuse. |
| API7 Server Side Request Forgery | Avoid server-side fetching; if image URL fetch is added, block private IP and metadata URLs. |
| API8 Security Misconfiguration | Strict CORS, no debug endpoints, environment validation, no default admin in production. |
| API9 Improper Inventory Management | Maintain `docs/openapi.yaml`, version APIs, remove deprecated endpoints. |
| API10 Unsafe Consumption of APIs | Validate third-party payloads, use timeouts, webhook signatures, and mapping validation. |

## CORS

- No wildcard CORS for authenticated APIs.
- LAN mode should restrict origins to configured LAN or localhost origins.
- SaaS mode should restrict origins to production domains.

## Audit Logging

Audit important writes:

- authentication events
- role changes
- product/category/modifier changes
- order lifecycle changes
- checkout/payment
- cancel/void
- daily closing
- settings and branch changes

Each audit log includes `request_id`, user, organization, branch, IP address, user agent, action, entity type, entity id, before/after JSON when safe.

