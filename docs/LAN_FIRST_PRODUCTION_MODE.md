# LAN-First Production Mode

## Purpose

LAN-first production mode allows VietOrder to run on one local computer or LAN server while phones and tablets share the same backend API and database on the same Wi-Fi.

This is not public Internet hosting. It is a bridge between the current MVP and future SaaS deployment.

## Same-Wi-Fi Diagram

```mermaid
flowchart LR
  Phone["Staff phone"] --> WiFi["Same Wi-Fi / LAN"]
  Tablet["Kitchen tablet"] --> WiFi
  Cashier["Cashier tablet"] --> WiFi
  Customer["Customer QR phone"] --> WiFi
  WiFi --> Server["Central VietOrder LAN server"]
  Server --> API["Backend API"]
  API --> Postgres["Local PostgreSQL"]
```

## Operating Model

- Run one central LAN server.
- Phones/tablets open the central LAN IP.
- Use a shared PostgreSQL database.
- Keep local/demo mode available for training and test data.
- Use API mode for real shared sales data after API migration is stable.

## LAN Commands During Current MVP

Development LAN:

```bash
npm run dev:lan
```

Production-like LAN with current local JSON API:

```bash
npm run serve:lan
```

Future LAN API mode:

```bash
npm run build
node server.mjs
```

The exact future API command will be defined in the backend API phase.

## Finding the LAN IP on Windows

```powershell
ipconfig
```

Use the IPv4 address of the active Wi-Fi or Ethernet adapter.

Example:

```text
http://192.168.1.20:4175
```

## Firewall Guidance

Recommended LAN-first rules:

- Allow inbound access only from the LAN subnet, for example `192.168.0.0/16`.
- Block public inbound access.
- Do not port-forward the API router to the Internet.
- Keep management endpoints authenticated.
- Prefer IP allowlist for management endpoints in LAN mode.

## Environment Planning

Do not store real secrets in `.env.example`. Future LAN API mode should support variables like:

```env
VITE_DATA_MODE=api
VITE_API_BASE_URL=http://localhost:4175
DATABASE_URL=postgresql://vietorder:change-me@localhost:5432/vietorder
SESSION_SECRET=change-me
CORS_ORIGIN=http://localhost:5173
LAN_ALLOWED_CIDR=192.168.0.0/16
NODE_ENV=development
```

## HTTP Limitations on LAN

HTTP is acceptable only for local LAN development and testing with explicit warning.

Limitations:

- Secure cookies may require HTTPS.
- Service workers and PWA install flows may require secure context.
- Browser notification behavior may be limited.
- HTTP LAN mode is not suitable for public Internet.

Future HTTPS options:

- Reverse proxy with local certificate.
- `mkcert` for local testing.
- Real domain and TLS for SaaS mode.

## Security Requirements

- Use strong passwords even on LAN.
- Disable demo accounts when using real sales data.
- Enforce role and branch access.
- Do not trust frontend-submitted totals.
- Back up the database daily.
- Keep audit logs for payments, cancel, void, admin settings, and user changes.

## Optional Docker Compose Direction

Docker Compose should be optional so existing development flow is not broken.

Future minimum services:

- `postgres`
- `redis`, optional
- `api`, only if backend is containerized

Use named volumes and demo credentials only. Production credentials must be changed.

