# Offline and Device Requirements

## Purpose

Define mobile/tablet, LAN, device binding, printer, and offline requirements for VietOrder.

## Device Types

Existing enum includes:

- `STAFF_PHONE`
- `CASHIER_TABLET`
- `KITCHEN_TABLET`
- `OWNER_DEVICE`
- `CUSTOMER_BROWSER`

Recommended additions later:

- `PRINTER_BRIDGE`
- `QR_DISPLAY`
- `SELF_ORDER_KIOSK`

## Device Binding

Routes:

- `/admin/devices`
- `/admin/devices/:id`

APIs:

- `GET /api/devices`
- `POST /api/devices`
- `PATCH /api/devices/:id`
- `POST /api/devices/:id/bind`
- `POST /api/devices/:id/unbind`
- `GET /api/devices/:id/status`

Tables:

- Existing: `client_devices`.
- Proposed: `device_bindings`, `device_status_events`.

Requirements:

- Register each tablet/phone/kitchen display.
- Bind a device to one organization and branch.
- Assign device type.
- Store last seen time.
- Allow HQ owner to view all branch devices.
- Allow branch owner to view only its branch devices.
- Support revoking a lost device.

Priority:

- Phase 2.

## LAN and HTTPS

Requirements:

- LAN testing must still work for phones and tablets.
- Production API mode must support HTTPS behind a reverse proxy.
- PWA install should be tested on HTTPS or localhost.
- Same-origin local LAN MVP mode must remain available during migration.

Priority:

- MVP.

## Offline Ordering

Routes:

- `/sync-status`

APIs:

- `POST /api/sync/orders`
- `GET /api/sync/status`
- `POST /api/sync/retry`

Tables:

- Existing: `idempotency_keys`, `client_sync_logs`, `orders`, `order_items`.
- Proposed: `sync_conflicts`.

Requirements:

- Store offline order drafts in IndexedDB.
- Generate client idempotency key before submission.
- Queue submissions when offline.
- Auto-sync when network returns.
- Prevent duplicate orders with idempotency keys.
- Show sync status to staff.
- Do not allow silent loss of queued orders.

Priority:

- Phase 3.

## Offline Payments

Requirements:

- Cash can be recorded offline if local policy allows it.
- External online payments must not be marked paid without provider confirmation.
- Offline card/mobile payment capture requires certified provider flow and must not be faked.
- When payment is queued offline, mark it as pending sync and clearly show risk.

Priority:

- Future unless payment provider certification is completed.

## Offline Receipts and Printing

Requirements:

- Print kitchen ticket from local queued order when LAN/server is temporarily unavailable only if store policy allows.
- Mark local-only printed tickets with a sync pending indicator.
- Reconcile with server after sync.
- Avoid duplicate kitchen tickets by storing local print job idempotency keys.

Tables:

- Existing: `print_jobs`.
- Proposed: `local_print_receipts`, `printer_status_events`.

Priority:

- Phase 3.

## Multi-Device Sync

Requirements:

- Use SSE or WebSocket for live order updates.
- Broadcast order created, kitchen status changed, checkout, cancel, void, and print job status.
- Reconnect after network interruptions.
- Fetch missed events after reconnect using last event timestamp or event id.

APIs:

- `GET /api/events`
- `GET /api/orders?updatedSince=...`
- `GET /api/order-events?after=...`

Tables:

- Existing: `order_events`.
- Proposed: `device_event_offsets`.

Priority:

- SSE foundation: MVP.
- Missed event replay: Phase 2.

## Printer Requirements

Supported targets:

- LAN printer bridge.
- CloudPRNT-like polling.
- Browser/tablet Bluetooth bridge when supported by device and browser.
- Native Capacitor Bluetooth bridge later.

Routes:

- `/admin/printers`
- `/print-jobs`

APIs:

- `GET/POST/PATCH/DELETE /api/printers`
- `GET/POST/PATCH /api/print-jobs`
- `POST /api/print-jobs/:id/retry`

Tables:

- Existing: `print_jobs`.
- Proposed: `printers`, `printer_routes`, `printer_status_events`.

Requirements:

- Kitchen ticket.
- Receipt.
- Label.
- Category printer routing.
- Reprint.
- Printer status.
- Retry failed jobs.
- Audit printer settings.

Priority:

- MVP for print job queue.
- Phase 2 for printer settings.
- Phase 3 for native Bluetooth bridge.

## Conflict Handling

Conflict types:

- Duplicate order submission.
- Same order edited on two devices.
- Kitchen status changed while offline.
- Checkout submitted after order was voided.
- Product/modifier setting changed while a device has stale menu data.

Resolution rules:

- Order creation uses idempotency key, first accepted write wins.
- Kitchen status can only move through allowed transitions.
- Checkout requires fresh order status.
- Product/menu setting changes require device menu refresh.
- Conflicts must be visible in `/sync-status`.

Tables:

- Proposed: `sync_conflicts`.

Priority:

- Phase 3.

## Data Retention

Requirements:

- Clear local IndexedDB data on logout when device is not bound.
- Bound staff devices may retain menu cache and unsynced order queue.
- Customer QR browsers should not retain order history beyond active order status unless explicitly designed.
- Do not store real customer personal data in development fixtures.

Priority:

- MVP for logout cleanup.
- Phase 3 for full offline retention policies.
