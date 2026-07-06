# Offline Sync and Idempotency

## Scope

This document defines the future offline order queue. It does not implement IndexedDB or API sync in Phase 1.

## Storage

Use IndexedDB for offline order queue. Do not use localStorage for formal offline production data.

Offline order fields:

- clientGeneratedId
- idempotencyKey
- branchId
- order payload
- createdAt
- retryCount
- lastError
- syncStatus: PENDING, SYNCING, SYNCED, FAILED

## Offline Order Rules

1. Offline order can be created only if menu data is cached.
2. Store product snapshot:
   - product_id
   - product_name_snapshot
   - unit_price_snapshot
   - modifiers snapshot
   - quantity
   - subtotal
3. Sync orders one by one when network returns.
4. Use idempotency key on `POST /api/orders` or `POST /api/sync/orders`.
5. Backend returns the existing order if the same key already completed.
6. Backend must not create duplicate orders.
7. If product price changed while offline, keep snapshot price.
8. If product was disabled after offline creation, allow sync with snapshot and log warning.
9. If branch or menu version is too old, return a clear staff-review error.
10. UI shows online, offline, pending sync, sync failed, and manual retry states.

## Backend Idempotency Flow

```mermaid
sequenceDiagram
  participant Client
  participant API
  participant DB
  Client->>API: POST /api/orders with idempotencyKey
  API->>DB: Check idempotency_keys by org + branch + key
  alt completed key exists
    DB-->>API: stored response
    API-->>Client: existing order response
  else new key
    API->>DB: create idempotency key PENDING
    API->>DB: create order in transaction
    API->>DB: update key COMPLETED with response
    API-->>Client: created order response
  end
```

## Conflict Handling

Conflict cases:

- Same idempotency key with different request hash: return `409`.
- Menu version too old: return `422` with staff review message.
- Branch inactive: return `422`.
- Product deleted after offline order: allow snapshot sync only if product existed in cached menu and branch policy allows.
- Payment already completed: return existing paid order response.

## UI Requirements

- Show offline banner.
- Show count of pending orders.
- Show sync status per order.
- Provide manual retry for failed sync.
- Warn staff before logout if unsynced orders exist.

