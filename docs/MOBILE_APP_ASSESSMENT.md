# VietOrder Mobile App Assessment

## Recommendation

Use a staged PWA plus Capacitor path. Do not rewrite the product in React Native first.

The current React, Vite, TypeScript, and React Router codebase already contains the core POS workflows: POS ordering, order list, kitchen board, dashboard, reports, product/category/note administration, settings, branch permissions, payment method settings, and QR ordering. Reusing that surface as a PWA first, then wrapping it with Capacitor, keeps the working business logic intact while the backend is hardened for production.

## Current Architecture

- Frontend: React, Vite, TypeScript, React Router.
- Mobile support: responsive CSS, mobile/tablet Playwright coverage, staff bottom navigation.
- Data layer: browser localStorage first, plus a LAN JSON sync API at `/api/data`.
- Backend: `server.mjs` serves the production build and JSON persistence.
- Integrations: preliminary endpoints for CloudPRNT and external delivery webhooks.
- Storage risk: JSON files and localStorage are acceptable for MVP, but not for multi-device production consistency.

## Target Architecture

```mermaid
flowchart TD
  StaffApp["Staff PWA / Capacitor App"] --> Api["HTTPS API"]
  KitchenApp["Kitchen PWA / Capacitor App"] --> Api
  CustomerQr["Customer QR Web / PWA"] --> Api
  Api --> Db["PostgreSQL"]
  Api --> ObjectStorage["Product Image Storage"]
  Api --> Events["SSE or WebSocket Events"]
  Api --> Payments["LINE Pay / JKOPay"]
  Api --> Printer["MC-Print3 CloudPRNT / Native Bridge"]
  Api --> Delivery["foodpanda / Uber Eats"]
  Events --> StaffApp
  Events --> KitchenApp
```

## Roadmap

### Stage 1: PWA Mobile App

Status: Initial implementation is included in the PWA PR.

- Add installable manifest with Android, desktop, and iOS icons.
- Add service worker and offline fallback page.
- Add staff install prompt.
- Preserve LAN testing and HTTPS production support.
- Keep staff bottom navigation.
- Add PWA asset and mobile route tests.

### Stage 2: Production API and Database

Status: Planned.

- Extract API client abstraction from `src/lib/store.tsx`.
- Keep demo mode backed by localStorage for sales demos and local QA.
- Convert `docs/DATABASE_SCHEMA.sql` to Prisma or Drizzle.
- Use PostgreSQL in production.
- Add audit logs for order creation, status updates, checkout, void/cancel, product changes, note changes, payment changes, and settings changes.

### Stage 3: Real-Time Sync

Status: Planned after Stage 2.

- Add Server-Sent Events first because the app mostly needs server-to-client order updates.
- Upgrade to WebSocket only if bidirectional low-latency device control becomes necessary.
- Broadcast order creation, checkout, payment update, cancellation, void, and kitchen status changes.
- Add reconnect/backoff handling and a stale connection indicator.

### Stage 4: Capacitor Native App

Status: Planned after the API boundary is stable.

- Add Capacitor to the Vite app.
- Configure app id: `com.vietorder.pos`.
- Generate Android project first; iOS later.
- Add native splash/icon assets.
- Add safe-area and status bar configuration.
- Add push notification foundation.
- Build Android debug APK before TestFlight work.

### Stage 5: Offline Order Queue

Status: Planned after Stage 2 APIs exist.

- Add IndexedDB persistence.
- Add client-generated idempotency keys for order submission.
- Queue order creation while offline.
- Sync when network returns.
- Resolve conflicts for order status and checkout operations.

### Stage 6: Documentation and Issue Tracking

Status: Included in the planning PR.

- `docs/PWA_IMPLEMENTATION_PLAN.md`
- `docs/API_MIGRATION_PLAN.md`
- `docs/REALTIME_SYNC_PLAN.md`
- `docs/CAPACITOR_APP_PLAN.md`
- `docs/OFFLINE_ORDER_QUEUE_PLAN.md`

## Key Decisions

- Use PWA first to validate mobile ergonomics without app store friction.
- Use Capacitor instead of React Native to reuse the existing React/Vite code.
- Move persistence to PostgreSQL before deep native features.
- Use CloudPRNT over HTTPS for MC-Print3 as the default production printing path; keep Bluetooth as a native bridge exploration item.
- Keep customer QR ordering web-first so customers do not need to install an app.

## Risks

- localStorage and JSON persistence cannot safely support multiple devices at scale.
- iOS has stricter browser limitations around Bluetooth and background work.
- Push notifications require production HTTPS, platform credentials, and user permission handling.
- Payment provider secrets must live on the backend, never in the PWA or native app bundle.

## References

- MDN Web App Manifest: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
- MDN Service Worker API: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
- Capacitor documentation: https://capacitorjs.com/docs
