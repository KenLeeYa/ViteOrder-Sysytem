# Deployment: LAN-First and SaaS

## LAN-First Deployment

LAN-first is the next practical deployment target.

Components:

- React/Vite frontend served by the local API server or reverse proxy.
- Backend API on one local machine or LAN server.
- PostgreSQL on the same machine or local server.
- Optional Redis for realtime and queues after needed.

Do not expose the API publicly.

## LAN Setup Steps, Future API Mode

1. Install Node.js.
2. Install PostgreSQL or start optional Docker Compose database.
3. Configure `.env` with local-only secrets.
4. Run database migrations.
5. Seed demo data only for test mode.
6. Build frontend.
7. Start API server.
8. Open from phone/tablet using LAN IP.
9. Confirm firewall allows LAN subnet only.
10. Configure daily database backup.

## SaaS Deployment Target

Components:

- CDN/WAF/TLS
- Load balancer or API gateway
- Backend API cluster
- PostgreSQL primary
- Redis/queue
- Object storage
- Notification provider
- Printer bridge or print service
- Central logs
- Metrics and alerting
- Backup/PITR

## Environment Separation

Use separate configuration for:

- local demo
- LAN-first real sales
- staging
- SaaS production

Rules:

- Never commit `.env`.
- Never commit database passwords.
- Never commit private certificates.
- Never commit Android keystores.
- Never hard-code production API secrets.

## Management Endpoints

- Do not expose debug, migration, seed, metrics, or dev endpoints publicly.
- LAN mode: restrict by authentication and ideally local network/IP allowlist.
- SaaS mode: separate protected host or restricted subnet.

## Release Checklist

- `npm run test`
- `npm run build`
- `npm audit --audit-level=moderate`
- migration dry run, future
- backup verified, future
- smoke test core routes
- role/branch isolation QA
- QR order flow QA
- kitchen board QA
- report totals QA

