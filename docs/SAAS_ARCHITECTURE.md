# VietOrder LAN-First, SaaS-Ready Architecture

## Scope

This document defines the target architecture for VietOrder Web POS / VietOrder SaaS POS. Phase 1 is documentation only. It does not implement Prisma, PostgreSQL, backend API code, or frontend route changes.

Current reality:

- The system is used inside the same local network or same Wi-Fi.
- Public Internet deployment is not required for the next usable phase.
- LAN mode, demo/local mode, PWA, and Capacitor remain supported.

Target decision:

- Adopt Scheme C: multi-branch commercial SaaS architecture.
- Implement it in stages, starting with a LAN-first production-like API and shared database.

## Current LAN-First Architecture

```mermaid
flowchart TD
  Staff["Staff phone POS"] --> LAN["LAN IP or local hostname"]
  Cashier["Cashier tablet"] --> LAN
  Kitchen["Kitchen tablet"] --> LAN
  Owner["Owner dashboard"] --> LAN
  QR["Customer QR phone"] --> LAN
  LAN --> API["VietOrder backend API on local machine or LAN server"]
  API --> DB["Local PostgreSQL"]
  API -. optional .-> Redis["Local Redis for future realtime and queues"]
```

LAN-first rules:

- Do not expose the API to the public Internet.
- Devices connect to one central LAN server.
- PostgreSQL is the formal source of truth.
- HTTP may be used only for local LAN development with clear warning.
- Production SaaS requires HTTPS.
- Demo/local mode stays available until API mode is stable.

## Future SaaS Architecture

```mermaid
flowchart TD
  Clients["Client devices: staff, cashier, kitchen, owner, QR menu"] --> CDN["CDN / WAF / TLS"]
  CDN --> LB["Load balancer / API gateway"]
  LB --> APICluster["Backend API cluster"]
  APICluster --> PG["PostgreSQL primary"]
  PG -. future .-> Replica["Read replica"]
  APICluster --> Redis["Redis / queue"]
  APICluster --> ObjectStorage["Object storage"]
  APICluster --> Notify["Notification providers"]
  APICluster --> Printer["Printer service"]
  APICluster --> Logs["Centralized logs"]
  APICluster --> Metrics["Metrics and alerting"]
  PG --> Backup["Backup / PITR"]
```

## Service Responsibilities

Frontend app:

- React + Vite + TypeScript.
- Browser, PWA, and Capacitor Android shell.
- Uses REST API for writes and queries.
- Uses SSE for realtime notifications.
- May cache menu, categories, modifiers, branch settings, language text, and offline pending orders.
- Must not be the formal production data store.

Backend API:

- Owns authentication, authorization, validation, totals calculation, order state transitions, and audit logging.
- Recalculates item subtotal, modifier price delta, discount, final amount, payment amount, and change amount.
- Persists to PostgreSQL before emitting realtime events.
- Scopes every request to organization and branch.

PostgreSQL:

- Formal source of truth for LAN-first and SaaS modes.
- Stores organizations, branches, users, products, modifiers, orders, payments, audit logs, idempotency keys, order events, print jobs, devices, and sync logs.

Redis, future:

- Realtime pub/sub when API scales beyond one process.
- Queue state, locks, rate limits, and worker coordination.
- Never the source of truth.

Worker process, future:

- Print jobs.
- Notifications.
- CSV/report exports.
- Scheduled backup checks.

Object storage, future:

- Product images.
- Exported reports.
- Attachments for integrations.

## Device Role Mapping

| Device | Typical route | Required role | Branch scope |
| --- | --- | --- | --- |
| Staff phone POS | `/pos` | STAFF, MANAGER, OWNER | Assigned branch |
| Cashier tablet | `/orders`, `/orders/:id` | STAFF, MANAGER, OWNER | Assigned branch |
| Kitchen tablet | `/kitchen` | KITCHEN, MANAGER, OWNER | Assigned branch |
| Owner dashboard | `/dashboard`, reports | OWNER, MANAGER | OWNER all organization branches; MANAGER assigned branches |
| Customer QR phone | `/menu`, `/menu/:branchId` | Public token | Single branch token/table token |

## Core Principles

1. PostgreSQL is the only formal source of truth.
2. All writes go through the backend API.
3. Frontend caches are temporary and recoverable.
4. Backend calculates trusted totals.
5. Every request is scoped to organization and branch.
6. Realtime events are notifications only.
7. Offline sync uses idempotency keys.
8. Reports are backend-generated.
9. Audit logs are mandatory for important writes.
10. Security is part of the first API migration, not a later add-on.

## Existing Routes That Must Not Break

- `/`
- `/login`
- `/pos`
- `/orders`
- `/orders/:id`
- `/kitchen`
- `/dashboard`
- `/reports/daily`
- `/reports/products`
- `/admin/products`
- `/admin/categories`
- `/admin/product-notes`
- `/admin/settings`
- `/menu`
- `/menu/:branchId`

