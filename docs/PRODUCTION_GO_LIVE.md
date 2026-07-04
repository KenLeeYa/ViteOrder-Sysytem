# Production Go-Live Notes

## What Is Ready Now

This repository now has:

- Mobile and tablet responsive UI
- LAN testing scripts
- PWA metadata and service worker
- Unit tests
- Mobile/tablet Playwright smoke tests
- Production build
- Docker static hosting setup
- GitHub Actions CI

## Important Limitation

The current app stores orders in browser `localStorage`.

That means it is suitable for:

- Demo
- Single-device test
- UI acceptance testing
- Internal process review

It is not suitable for true multi-device restaurant operations yet, because cashier, kitchen, staff phones, and customer QR pages will not share one central order database.

## Minimum Architecture For Real Operations

Use this before opening for real orders:

```text
Mobile/Tablet Browser
        |
        v
Frontend App
        |
        v
Backend API + Auth
        |
        v
PostgreSQL
```

Recommended next implementation:

- API server: Next.js route handlers, Fastify, Hono, or NestJS
- Database: PostgreSQL
- ORM: Prisma or Drizzle
- Session: secure HTTP-only cookie
- Kitchen live updates: WebSocket or Server-Sent Events
- Hosting: Render, Railway, Fly.io, VPS, or Docker on a NAS/server

## Static Docker Deployment

Build and run the current frontend:

```bash
docker build -t vietorder-web-pos .
docker run --rm -p 8080:80 vietorder-web-pos
```

Open:

```text
http://SERVER_IP:8080
```

Use this only for demo/single-device operation until the backend database is implemented.

## Validation Before Release

```bash
npm ci
npm run test
npm run build
npm run dev:lan
npm run test:e2e
```

The E2E smoke tests cover both phone and tablet viewports:

- Owner login
- POS order submission
- Checkout with discount
- Kitchen pending/preparing/ready/completed flow
- Dashboard and daily report visibility
- Product note management visibility
- Public QR menu order submission
