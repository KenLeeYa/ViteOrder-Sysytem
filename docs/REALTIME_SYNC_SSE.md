# Realtime Sync with Server-Sent Events

## Decision

Use SSE first.

Rationale:

- Restaurant order updates are mostly server-to-client.
- Staff and kitchen send writes through REST API.
- Server pushes updates to connected devices.
- SSE is simpler than WebSocket for the first production API.

## Endpoint

```text
GET /api/events
```

The endpoint authenticates the session and scopes events by organization and branch.

## Events

- ORDER_CREATED
- ORDER_UPDATED
- ORDER_STATUS_CHANGED
- ORDER_PAID
- ORDER_CANCELLED
- ORDER_VOIDED
- PRODUCT_UPDATED
- MENU_UPDATED
- PRINT_JOB_CREATED
- PRINT_JOB_UPDATED
- DAILY_CLOSING_COMPLETED

## Persistence Rule

```mermaid
sequenceDiagram
  participant Client
  participant API
  participant DB
  participant SSE
  Client->>API: REST write request
  API->>DB: transaction persists change
  API->>DB: create order_events record
  API->>SSE: emit event after commit
  SSE-->>Client: event notification
  Client->>API: refresh affected resource
```

Rules:

1. Persist changes to PostgreSQL first.
2. Create `order_events` record.
3. Emit SSE event.
4. Client receives event and refreshes affected resource.
5. If SSE disconnects, client reconnects.
6. Client has fallback polling.
7. SSE is not the source of truth.
8. Events are scoped by organization and branch.
9. Kitchen tablet for branch A cannot receive branch B events.
10. Owner dashboard can receive all branch events only if authorized.

## Reconnection

Client behavior:

- reconnect with exponential backoff
- show connection status
- refresh open order list after reconnect
- fallback to polling if SSE fails repeatedly

## Scaling Later

Use Redis Pub/Sub or Redis Streams only when scaling beyond one API process.

Redis Pub/Sub is not durable. PostgreSQL remains authoritative.

