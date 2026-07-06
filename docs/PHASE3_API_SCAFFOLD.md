# Phase 3 Backend API Scaffold

## Scope

Phase 3 adds backend API guardrails to the existing LAN server without migrating POS, QR menu, kitchen board, reports, or admin pages away from the current local/demo data flow.

Implemented in this phase:

- request id header
- standard API error envelope for scaffolded endpoints
- strict CORS allowlist behavior
- OPTIONS preflight handling
- JSON content-type validation for scaffolded write APIs
- request body size enforcement through existing body reader
- `/api/health`
- `/api/version`
- `/api/events` SSE handshake and heartbeat
- `501 API_NOT_IMPLEMENTED` placeholders for documented API groups

Not implemented in this phase:

- login/session persistence
- database-backed CRUD APIs
- order creation through PostgreSQL
- checkout/payment API
- authorization middleware
- Prisma repository layer
- frontend migration from local/demo mode to API mode

## Implemented Endpoints

```text
GET /api/health
GET /api/version
GET /api/events
OPTIONS /api/*
```

`/api/events` returns an SSE stream with a `connected` event and heartbeat events. It is a transport scaffold only; order events will be emitted after database writes in a later realtime phase.

## Placeholder Endpoint Groups

The following documented endpoint groups now return a standard `501 API_NOT_IMPLEMENTED` response instead of falling through to the frontend SPA:

- `/api/auth`
- `/api/organizations`
- `/api/branches`
- `/api/users`
- `/api/roles`
- `/api/products`
- `/api/categories`
- `/api/modifier-groups`
- `/api/modifier-items`
- `/api/orders`
- `/api/kitchen/orders`
- `/api/reports`
- `/api/sync`
- `/api/public`

Existing LAN MVP endpoints continue to work:

- `/api/data`
- `/api/print-jobs`
- `/api/cloudprnt`
- `/api/external/*`

## Error Format

```json
{
  "error": {
    "code": "API_NOT_IMPLEMENTED",
    "message": "orders API is documented but not implemented in Phase 3.",
    "requestId": "uuid",
    "details": {
      "path": "/api/orders",
      "method": "POST"
    }
  }
}
```

## CORS

Allowed origins are:

- the same request origin
- `APP_URL`
- comma-separated `CORS_ORIGIN`

Authenticated SaaS APIs must not use wildcard CORS.

## QA Checks

Run:

```bash
npm run verify
npm run test:e2e
npm run audit:moderate
```

Server smoke checks:

```bash
npm run build
node server.mjs
```

Then:

```bash
curl http://127.0.0.1:4175/api/health
curl http://127.0.0.1:4175/api/version
curl -i -X POST http://127.0.0.1:4175/api/orders -H "Content-Type: text/plain" --data "bad"
curl -i -X POST http://127.0.0.1:4175/api/orders -H "Content-Type: application/json" --data "{}"
```

Expected:

- `/api/health` returns `200`
- `/api/version` returns `200`
- text/plain write returns `415`
- JSON write returns `501`

