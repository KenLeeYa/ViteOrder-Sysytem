# Real-Time Sync Plan

## Objective

Keep POS, order list, kitchen display, and checkout views synchronized without manual refresh.

## Recommended Transport

Use Server-Sent Events first.

Reasons:

- VietOrder primarily needs server-to-client broadcasts.
- SSE is simpler than WebSocket for reconnecting event streams.
- It works well behind common HTTP reverse proxies.
- WebSocket can be evaluated later for deep device-control features.

## Event Endpoint

```text
GET /api/events
```

Authentication:

- Requires a valid session.
- Filters events by store/branch.
- Headquarters users may subscribe to aggregate headquarters events when allowed.

## Event Types

```ts
type RealtimeEvent =
  | { type: "ORDER_CREATED"; storeId: string; orderId: string }
  | { type: "ORDER_UPDATED"; storeId: string; orderId: string }
  | { type: "ORDER_STATUS_CHANGED"; storeId: string; orderId: string; status: string }
  | { type: "ORDER_PAID"; storeId: string; orderId: string; paymentId: string }
  | { type: "ORDER_CANCELLED"; storeId: string; orderId: string }
  | { type: "ORDER_VOIDED"; storeId: string; orderId: string }
  | { type: "PRODUCT_UPDATED"; storeId: string; productId: string }
  | { type: "MENU_UPDATED"; storeId: string };
```

## Frontend Client

Create:

```text
src/lib/realtimeClient.ts
```

Responsibilities:

- Subscribe after login.
- Reconnect with backoff.
- Expose connection status.
- Trigger cache refresh through the data client.
- Avoid duplicate refresh storms by debouncing related events.

## UI Integration

POS:

- Refresh menu when `MENU_UPDATED` or `PRODUCT_UPDATED` arrives.
- Show stale connection warning if disconnected.

Orders:

- Refresh order list when order events arrive.
- Keep currently viewed order detail synchronized.

Kitchen:

- New orders appear without refresh.
- Highlight newly arrived orders.
- Play sound only after user enables sound.

Dashboard and reports:

- Refresh summary metrics after paid/cancel/void events.
- Keep reports manual-refresh capable for large date ranges.

## Backend Broadcast Points

Broadcast after committed database transactions:

- order creation
- status update
- checkout/payment
- cancel
- void
- product/category/note changes
- menu publish/update

## Testing

Unit tests:

- Event serialization.
- Reconnect/backoff calculation.
- Event filtering by store and role.

E2E tests:

- Two browser contexts logged into the same branch.
- Create QR/POS order in one context.
- Kitchen/order list updates in another context without reload.
- Disconnect/reconnect restores latest state.

## Acceptance Criteria

- Kitchen receives new orders without manual refresh.
- Order list receives status and payment updates without manual refresh.
- Disconnected clients show a visible stale indicator.
- Reconnected clients refresh the latest server state.
