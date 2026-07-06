# Backup and Disaster Recovery Runbook

## Scope

This runbook covers future PostgreSQL LAN-first and SaaS modes. Phase 1 does not add PostgreSQL yet.

## LAN-First Backup

Daily backup is required when real sales data is used.

Example backup command:

```bash
pg_dump "$DATABASE_URL" --format=custom --file=backups/vietorder-$(date +%Y%m%d).dump
```

Windows PowerShell example:

```powershell
$date = Get-Date -Format yyyyMMdd
pg_dump $env:DATABASE_URL --format=custom --file "backups/vietorder-$date.dump"
```

If Docker Compose is used:

```bash
docker compose exec postgres pg_dump -U vietorder -d vietorder --format=custom --file=/tmp/vietorder.dump
docker compose cp postgres:/tmp/vietorder.dump ./backups/vietorder.dump
```

## Restore

Create a new empty database, then restore:

```bash
pg_restore --clean --if-exists --dbname "$DATABASE_URL" backups/vietorder-YYYYMMDD.dump
```

Docker example:

```bash
docker compose cp ./backups/vietorder.dump postgres:/tmp/vietorder.dump
docker compose exec postgres pg_restore --clean --if-exists -U vietorder -d vietorder /tmp/vietorder.dump
```

## Backup Storage Rules

- Store backups outside the application folder.
- Keep at least one offline copy.
- Do not commit backups to Git.
- Encrypt backups if they leave the restaurant computer.
- CSV export does not replace database backup.

## SaaS Backup Target

- Daily automated backups.
- Point-in-time recovery recommended.
- 14 to 30 days retention.
- Monthly restore test.
- Audit log retention policy.
- Backup monitoring and alerting.

## Disaster Recovery Checklist

1. Confirm latest backup timestamp.
2. Provision database.
3. Restore dump.
4. Run migration status check.
5. Start API in maintenance mode if needed.
6. Verify login.
7. Verify orders and payments.
8. Verify reports.
9. Record recovery time and issues.

## Monitoring Requirements

- Log API errors.
- Log failed logins.
- Log authorization denials.
- Log rate limit hits.
- Add `/api/health`.
- Add `/api/version`.
- Future: Sentry, uptime monitor, metrics dashboard, alerting.

