# Phase 4-10 API Foundation

This document records the completed backend foundation after the Phase 3 API scaffold.

## Status

Phase 4-10 are implemented as a production API foundation while preserving the existing LAN MVP endpoints.

Completed:

- Phase 4: Login, signed cookie sessions, branch role context, and audit logs for important writes.
- Phase 5: Branch, user, category, product, modifier group, and modifier item APIs.
- Phase 6: Order creation, kitchen status updates, checkout, cancel, void, reports, product sales reports, and CSV exports.
- Phase 7: Server-Sent Events endpoint for order and kitchen updates.
- Phase 8: Report and sales aggregation API with branch isolation.
- Phase 9: Offline sync API entry points with idempotency-key support for order creation.
- Phase 10: Print job API backed by PostgreSQL, while keeping legacy LAN print jobs available when no API session is present.

Not included yet:

- Native push notification delivery.
- Provider-certified LINE Pay, JKO Pay, foodpanda, and Uber Eats production integrations.
- PostgreSQL migration from existing browser localStorage data.

## Runtime Modes

The server keeps two modes available at the same time:

- Production API mode uses `DATABASE_URL` and authenticated `/api/*` routes.
- LAN MVP mode still serves `/api/data`, `/api/cloudprnt`, `/api/external/*`, and unauthenticated legacy `/api/print-jobs` behavior for local testing.

## Demo Accounts

All demo users use this password:

```text
ChangeMe123!
```

Accounts:

```text
hq-owner@vietorder.local       HQ OWNER
hq-manager@vietorder.local     HQ MANAGER
hq-staff@vietorder.local       HQ STAFF
hq-kitchen@vietorder.local     HQ KITCHEN
branch01-owner@vietorder.local Branch 01 OWNER
branch01-staff@vietorder.local Branch 01 STAFF
```

Login payload:

```json
{
  "email": "hq-owner@vietorder.local",
  "password": "ChangeMe123!",
  "branchCode": "HQ"
}
```

## Permission Rules

- HQ owner can list and manage all branches.
- Branch owner can only list and manage data for the signed-in branch.
- Branch owner cannot manage headquarters branch settings.
- Manager and staff routes are scoped to the signed-in branch.
- Kitchen routes are limited to kitchen-capable roles.
- Void operations require owner or manager role.

## Local QA Commands

PowerShell:

```powershell
$env:DATABASE_URL="postgresql://vietorder:change-me@localhost:55432/vietorder"
$env:SESSION_SECRET="local-dev-session-secret"
docker compose up -d postgres redis
npm run prisma:migrate:deploy
npm run prisma:seed
npm run verify
npm run test:e2e
npm run audit:moderate
```

Start a LAN server:

```powershell
$env:DATABASE_URL="postgresql://vietorder:change-me@localhost:55432/vietorder"
$env:SESSION_SECRET="local-dev-session-secret"
$env:HOST="0.0.0.0"
$env:PORT="4175"
node server.mjs
```

Smoke check:

```powershell
Invoke-RestMethod http://127.0.0.1:4175/api/health
```

Expected database status:

```json
{
  "ok": true,
  "status": "ok",
  "database": "ok"
}
```

