# Printer and Notification Architecture

## Principles

- Print jobs are persisted in PostgreSQL.
- Printer failure does not delete the job.
- Notifications are best-effort.
- PostgreSQL order data remains authoritative.
- Notification or printer failure must not break order creation.

## Print Jobs

Create print jobs for:

- Kitchen ticket when an order is created or accepted.
- Receipt when an order is paid.

Required fields:

- organization_id
- branch_id
- order_id
- type: KITCHEN_TICKET, RECEIPT
- status: PENDING, PRINTED, FAILED, CANCELLED
- payload
- printer_id nullable
- retry_count
- last_error nullable
- created_at
- printed_at nullable
- updated_at

## LAN-First Printing

Options:

1. CloudPRNT-compatible printer pulls jobs from API endpoints.
2. Local printer bridge polls `/api/print-jobs`.
3. Tablet/phone Bluetooth printing remains a device-specific option for Android testing.

Future endpoints:

- `GET /api/print-jobs`
- `PATCH /api/print-jobs/:id`
- `GET /api/cloudprnt`
- `POST /api/cloudprnt`
- `DELETE /api/cloudprnt/job/:id`

## Retry Rules

- Failed print job remains stored.
- Increment retry count.
- Store last error.
- Staff can retry manually.
- Do not generate duplicate kitchen tickets unless explicitly reprinted.

## Notifications

Current LAN-first:

- In-app notifications.
- Browser notification if allowed.
- Kitchen sound alert if user enables sound.

Future SaaS:

- Web Push.
- LINE Messaging API.
- SMS provider.
- Email reports.

Rules:

- Store notification attempts if implemented.
- Do not include secrets in notification payloads.
- Do not fail order creation if notification provider fails.
- Respect branch and organization scope.

