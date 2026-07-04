# Mobile and Tablet Architecture

## Local LAN Testing

Run the app so phones and tablets on the same Wi-Fi can open it:

```bash
npm run dev:lan
```

Then open this from another device:

```text
http://YOUR_COMPUTER_LAN_IP:5175
```

On Windows, allow Node.js/Vite through the firewall if prompted.

## Current MVP Data Model

The current MVP stores data in browser `localStorage`.

This is good for:

- Fast UI testing
- Single-device demo
- Offline-ish product flow validation
- POS/kitchen/report UX iteration

It is not suitable for real multi-device restaurant use because each phone, tablet, or browser keeps its own copy of orders.

## Recommended Production Architecture

Use a central server and database:

```text
Phone / Tablet / Kitchen Display / Owner Dashboard
        |
        | HTTPS / WebSocket
        v
Backend API
        |
        v
PostgreSQL
```

Recommended stack:

- Frontend: React + Vite or Next.js
- Backend: Next.js API Routes, Fastify, Hono, or NestJS
- Database: PostgreSQL
- ORM: Prisma or Drizzle
- Auth: Cookie session or JWT with refresh tokens
- Real-time kitchen updates: WebSocket or Server-Sent Events
- Deployment: Railway/Fly.io/Render/VPS for API + PostgreSQL, Vercel/Cloudflare Pages for frontend

## Device-Specific UX

Recommended roles by device:

- Staff phone: `/pos`, `/orders/:id`
- Cashier tablet: `/orders`, `/orders/:id`, `/dashboard`
- Kitchen tablet: `/kitchen`
- Customer QR: `/menu`
- Owner desktop/tablet: `/dashboard`, `/reports/daily`, `/admin/*`

## Next Engineering Step

Move these local operations to API endpoints:

- Login/session
- Product/category/note management
- Create order
- Checkout
- Kitchen status transitions
- Cancel/void
- Reports and CSV export

After that, all devices will see the same orders immediately.
