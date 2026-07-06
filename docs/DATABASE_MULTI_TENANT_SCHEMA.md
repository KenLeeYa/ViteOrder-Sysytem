# Multi-Tenant Database Schema Plan

## Scope

This started as the Phase 1 schema specification. Phase 2 implements it in `prisma/schema.prisma` with PostgreSQL migrations.

Prisma is the selected ORM for the first production database migration.

## Multi-Tenant Rules

- Every major table includes `organization_id`.
- Every branch-scoped table includes `branch_id`.
- Every query includes tenant and branch scoping.
- Users cannot access another organization.
- Branch users cannot access another branch unless explicitly assigned.
- PostgreSQL is the formal source of truth.
- Redis, SSE, WebSocket, and local cache are not sources of truth.

## Core Entities

### organizations

| Field | Notes |
| --- | --- |
| id | Primary key |
| name | Organization display name |
| tax_id | Optional |
| status | ACTIVE, SUSPENDED, CLOSED |
| created_at | Timestamp |
| updated_at | Timestamp |

### branches

| Field | Notes |
| --- | --- |
| id | Primary key |
| organization_id | Required |
| code | Unique inside organization |
| name | Branch name |
| timezone | Default `Asia/Taipei` |
| currency | Default `TWD` |
| address | Optional |
| phone | Optional |
| is_active | Boolean |
| created_at | Timestamp |
| updated_at | Timestamp |

### users

| Field | Notes |
| --- | --- |
| id | Primary key |
| organization_id | Required |
| name | Display name |
| email | Unique within organization |
| password_hash | Never returned to clients |
| is_active | Boolean |
| created_at | Timestamp |
| updated_at | Timestamp |

### user_branch_roles

| Field | Notes |
| --- | --- |
| id | Primary key |
| user_id | Required |
| branch_id | Required |
| role | OWNER, MANAGER, STAFF, KITCHEN |
| is_active | Boolean |
| created_at | Timestamp |
| updated_at | Timestamp |

Role rules:

- OWNER may access all branches within the organization.
- MANAGER may access assigned branches.
- STAFF may access POS, orders, and checkout only for assigned branches.
- KITCHEN may access kitchen board only for assigned branches.

### product_categories

Fields:

- id
- organization_id
- branch_id nullable if shared across branches
- name_zh, name_en, name_vi, name_ja, name_ko, name_th, name_ms
- sort_order
- is_active
- created_at
- updated_at

### products

Fields:

- id
- organization_id
- branch_id nullable if shared across branches
- category_id
- name_zh, name_en, name_vi, name_ja, name_ko, name_th, name_ms
- description
- price
- image_url
- sort_order
- is_active
- created_at
- updated_at

### modifier_groups

Supports:

- required and optional groups
- single-select and multi-select
- multilingual group names
- branch-scoped or organization-shared groups
- product mapping through `product_modifier_groups`

### modifier_items

Supports:

- multilingual item names
- positive or negative `price_delta`
- active/inactive state
- sort order

### product_modifier_groups

Maps products to modifier groups.

Required fields:

- organization_id
- branch_id
- product_id
- modifier_group_id
- sort_order
- is_active

## Orders

### orders

Fields:

- id
- organization_id
- branch_id
- order_no
- client_generated_id nullable
- idempotency_key nullable
- order_type: DINE_IN, TAKEOUT, DELIVERY
- source: STAFF, QR_MENU, FOODPANDA, UBEREATS, OTHER_EXTERNAL
- status: DRAFT, PENDING, ACCEPTED, PREPARING, READY, PAID, CANCELLED, VOIDED
- table_no nullable
- customer_name nullable
- customer_phone nullable
- note nullable
- total_amount
- discount_amount
- final_amount
- created_by_user_id nullable
- paid_by_user_id nullable
- paid_at nullable
- cancelled_at nullable
- voided_at nullable
- created_at
- updated_at

Constraints:

- Unique `branch_id + order_no`.
- Unique `branch_id + idempotency_key` when idempotency key is not null.

### order_items

Fields:

- id
- organization_id
- branch_id
- order_id
- product_id nullable
- product_name_zh_snapshot
- product_name_en_snapshot
- product_name_vi_snapshot
- unit_price
- quantity
- subtotal
- note
- created_at
- updated_at

### order_item_modifiers

Fields:

- id
- organization_id
- branch_id
- order_item_id
- modifier_group_name_snapshot
- modifier_item_name_snapshot
- price_delta
- quantity
- subtotal
- created_at

## Payments and Daily Closing

### payments

Fields:

- id
- organization_id
- branch_id
- order_id
- method: CASH, LINE_PAY, JKO_PAY, FOODPANDA, UBEREATS, OTHER
- amount
- received_amount nullable
- change_amount nullable
- reference_no nullable
- note nullable
- created_by_user_id
- created_at

Payment method configuration should be modeled separately in Phase 2 if branch-level payment visibility is required.

### daily_closings

Fields:

- id
- organization_id
- branch_id
- business_date
- expected_cash_amount
- actual_cash_amount
- difference_amount
- note
- closed_by_user_id
- closed_at
- created_at
- updated_at

## Audit and Idempotency

### audit_logs

Fields:

- id
- organization_id
- branch_id nullable
- user_id nullable
- action
- entity_type
- entity_id
- before_json nullable
- after_json nullable
- ip_address
- user_agent
- request_id
- created_at

Mandatory audit actions:

- login failures and successful login
- order create/update/status changes
- checkout/payment
- cancel/void
- user changes
- role changes
- branch settings changes
- product/category/modifier changes
- daily closing

### idempotency_keys

Fields:

- id
- organization_id
- branch_id
- user_id nullable
- key
- request_hash
- response_json nullable
- status: PENDING, COMPLETED, FAILED
- expires_at
- created_at
- updated_at

## Events, Printing, and Devices

### order_events

Fields:

- id
- organization_id
- branch_id
- order_id
- event_type: ORDER_CREATED, ORDER_ACCEPTED, ORDER_PREPARING, ORDER_READY, ORDER_PAID, ORDER_CANCELLED, ORDER_VOIDED, ORDER_UPDATED
- payload_json
- created_by_user_id nullable
- created_at

### print_jobs

Fields:

- id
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

### client_devices

Fields:

- id
- organization_id
- branch_id
- device_name
- device_type: STAFF_PHONE, CASHIER_TABLET, KITCHEN_TABLET, OWNER_DEVICE, CUSTOMER_BROWSER
- last_seen_at
- created_at
- updated_at

### client_sync_logs

Fields:

- id
- organization_id
- branch_id
- client_device_id nullable
- client_generated_id
- idempotency_key
- entity_type
- entity_id nullable
- sync_status: PENDING, SYNCED, FAILED
- last_error nullable
- created_at
- updated_at

### integration_credentials

Future use only:

- External delivery platforms.
- Payment providers.
- Printer services.

Secrets must be stored securely and never exposed to the frontend.

## Required Indexes

- `organization_id`
- `branch_id`
- `orders(status)`
- `orders(created_at)`
- `orders(paid_at)`
- `orders(branch_id, order_no)`
- `orders(branch_id, idempotency_key)`
- `products(branch_id, category_id)`
- `product_categories(branch_id, sort_order)`
- `audit_logs(created_at)`
- `idempotency_keys(branch_id, key)`
- `print_jobs(branch_id, status)`
- `order_events(branch_id, created_at)`
