# Phase 2 Database Setup

## Scope

This phase adds the Prisma/PostgreSQL schema, generated migration SQL, a safe catalog seed script, and optional Docker Compose services.

It does not change the current POS, QR menu, kitchen board, local/demo mode, or frontend data flow.

## Files

- `prisma/schema.prisma`
- `prisma/migrations/20260706000100_init_multitenant_schema/migration.sql`
- `prisma/seed.mjs`
- `docker-compose.yml`
- `.env.example`

## Local Database

Start optional PostgreSQL and Redis:

```bash
docker compose up -d postgres redis
```

Use demo credentials only for local/LAN testing:

```env
DATABASE_URL="postgresql://vietorder:change-me@localhost:55432/vietorder"
```

Production credentials must be changed and stored in `.env`, not committed.

## Prisma Commands

Validate schema:

```bash
$env:DATABASE_URL="postgresql://vietorder:change-me@localhost:55432/vietorder"
npm run prisma:validate
```

Generate Prisma Client:

```bash
$env:DATABASE_URL="postgresql://vietorder:change-me@localhost:55432/vietorder"
npm run prisma:generate
```

Apply migration locally:

```bash
$env:DATABASE_URL="postgresql://vietorder:change-me@localhost:55432/vietorder"
npm run prisma:migrate:dev
```

Seed demo catalog data:

```bash
$env:DATABASE_URL="postgresql://vietorder:change-me@localhost:55432/vietorder"
npm run prisma:seed
```

The seed now creates demo login users for the Phase 4-10 API foundation. See `docs/PHASE4_TO_10_API_FOUNDATION.md` for the account list and default password.

## Backup

Example backup:

```bash
docker compose exec postgres pg_dump -U vietorder -d vietorder --format=custom --file=/tmp/vietorder.dump
docker compose cp postgres:/tmp/vietorder.dump ./backups/vietorder.dump
```

CSV export is not a database backup.

## Rollout Guardrails

- Keep `VITE_DATA_MODE=local` until API mode is implemented and QA passes.
- Do not point production sales data at demo credentials.
- Do not commit `.env`, database dumps, passwords, certificates, or signing keys.
- Run route QA before any frontend is migrated from local mode to API mode.
