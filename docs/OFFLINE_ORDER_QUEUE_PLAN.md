# Offline Order Queue Plan

## Objective

Allow staff devices to keep taking orders during unstable network conditions, then sync safely when the connection returns.

## Storage

Use IndexedDB through a small wrapper library such as `idb` or Dexie.

Suggested stores:

- `cachedMenu`
- `pendingOrders`
- `pendingStatusUpdates`
- `syncAttempts`

## Pending Order Shape

```ts
type PendingOfflineOrder = {
  clientGeneratedId: string;
  idempotencyKey: string;
  storeId: string;
  orderType: "DINE_IN" | "TAKEOUT" | "DELIVERY";
  tableNo?: string;
  note?: string;
  items: Array<{
    productId: string;
    productNameSnapshot: string;
    unitPriceSnapshot: number;
    quantity: number;
    notes: string[];
    subtotal: number;
  }>;
  totalAmount: number;
  createdAt: string;
  retryCount: number;
  lastError?: string;
  syncStatus: "PENDING" | "SYNCING" | "SYNCED" | "FAILED";
};
```

## Idempotency

Every offline order must include:

```text
Idempotency-Key: <client-generated-key>
```

Server behavior:

- If key is new, create the order.
- If key already exists, return the existing order.
- Never create duplicate orders for the same idempotency key.

## Frontend Behavior

When offline:

- Show a persistent offline banner.
- Allow order creation only if the menu is cached.
- Mark queued orders as pending sync.
- Disable checkout for unsynced orders unless a future policy allows local cash-only checkout.

When network returns:

- Sync pending orders automatically.
- Retry with exponential backoff.
- Allow manual retry.
- Show last error for failed sync.

## Conflict Rules

Product changed while offline:

- Keep snapshot name and price from the queued order.
- Server stores snapshot values on order items.

Product disabled while offline:

- Allow already-created offline orders to sync with snapshot.
- Do not allow new offline orders for products missing from cached menu.

Order status conflict:

- Do not overwrite server status silently.
- Mark local update as conflict.
- Show manual review action.

## API Requirements

```text
POST /api/orders
Idempotency-Key: <key>
```

Request body:

- client generated id
- store id
- order type
- item snapshots
- note/table information
- created timestamp

Response:

- created order, or existing order for duplicate key
- sync status

## Testing

Unit tests:

- Queue insert/update/delete.
- Idempotency key generation.
- Retry state transitions.
- Conflict resolution helpers.

E2E tests:

- Cache menu, go offline, create order.
- Confirm queued order appears locally.
- Restore network.
- Confirm exactly one server order is created.
- Submit same idempotency key twice and confirm no duplicate.

## Acceptance Criteria

- Staff can create a queued order while offline if menu data is cached.
- Reconnect sync creates one server order per idempotency key.
- Duplicate submissions do not duplicate orders.
- Conflicts are visible and require manual handling.
