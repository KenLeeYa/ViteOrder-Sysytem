# Follow-Up API Migration Plan

## Objective

Move VietOrder from localStorage-first MVP persistence to a production API backed by PostgreSQL, while keeping a demo mode for local sales demos and emergency offline inspection.

## Current Data Flow

```mermaid
flowchart LR
  UI["React pages"] --> Store["src/lib/store.tsx"]
  Store --> LocalStorage["localStorage"]
  Store --> JsonApi["/api/data"]
  JsonApi --> JsonFiles["data/*.json"]
```

## Target Data Flow

```mermaid
flowchart LR
  UI["React pages"] --> ApiClient["src/lib/apiClient.ts"]
  ApiClient --> Backend["Production API"]
  Backend --> Postgres["PostgreSQL"]
  Backend --> Audit["audit_logs"]
  Backend --> Events["SSE/WebSocket"]
```

## Migration Steps

### Step 1: Add API Client Boundary

Status: implemented as the Phase 2 data client boundary.

Created files:

- `src/lib/dataClient.ts`
- `src/lib/localDataClient.ts`
- `src/lib/apiDataClient.ts`

The app still uses the existing `StoreProvider` API so UI pages do not need to be rewritten. Local/demo mode keeps the current localStorage plus LAN JSON API behavior, while API mode provides endpoint-backed placeholders for Phase 3.

The data client exposes typed methods:

- `login(input)`
- `getSession()`
- `listProducts(storeId)`
- `listCategories(storeId)`
- `listProductNoteOptions(storeId)`
- `listProductNoteGroups(storeId)`
- `createOrder(input)`
- `updateOrderStatus(orderId, input)`
- `checkout(orderId, input)`
- `cancelOrder(orderId, input)`
- `voidOrder(orderId, input)`
- `getKitchenBoard(storeId)`
- `getDailyReport(input)`
- `getProductSalesReport(input)`
- `exportCsv(type, input)`

Keep the existing store provider, but route all reads/writes through this boundary.

### Step 2: Demo Mode Adapter

Add two adapters behind the same interface:

- `localDataClient`: localStorage plus current seed data and LAN JSON API sync.
- `apiDataClient`: production HTTPS API endpoint adapter.

Selection:

- `VITE_DATA_MODE=local`
- `VITE_DATA_MODE=api`
- `VITE_API_BASE_URL=https://pos.example.com`

### Step 3: Schema Conversion

Convert `docs/DATABASE_SCHEMA.sql` to Prisma or Drizzle.

Recommended for this project:

- Prisma if the priority is faster CRUD implementation and migrations.
- Drizzle if the priority is smaller runtime footprint and SQL-like control.

Initial PostgreSQL tables:

- organizations
- stores
- users
- sessions
- product_categories
- products
- product_note_options
- product_note_groups
- product_note_group_products
- product_note_group_options
- orders
- order_items
- order_item_modifiers
- payments
- payment_methods
- print_jobs
- external_integrations
- audit_logs

### Step 4: API Endpoints

Authentication:

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/session`

Catalog:

- `GET /api/products`
- `POST /api/products`
- `PATCH /api/products/:id`
- `DELETE /api/products/:id`
- `GET /api/categories`
- `POST /api/categories`
- `PATCH /api/categories/:id`
- `DELETE /api/categories/:id`

Notes:

- `GET /api/product-note-options`
- `POST /api/product-note-options`
- `PATCH /api/product-note-options/:id`
- `DELETE /api/product-note-options/:id`
- `GET /api/product-note-groups`
- `POST /api/product-note-groups`
- `PATCH /api/product-note-groups/:id`
- `DELETE /api/product-note-groups/:id`

Orders:

- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/:id`
- `PATCH /api/orders/:id/status`
- `POST /api/orders/:id/checkout`
- `POST /api/orders/:id/cancel`
- `POST /api/orders/:id/void`

Kitchen:

- `GET /api/kitchen/board`

Reports:

- `GET /api/reports/daily`
- `GET /api/reports/products`
- `GET /api/exports/:type.csv`

### Step 5: Audit Logs

Every important write should create an audit record:

- actor user id
- store id
- action
- entity type
- entity id
- before JSON
- after JSON
- request id
- IP
- user agent
- timestamp

Required audited actions:

- login failure and success
- order creation
- kitchen status update
- checkout
- payment update
- cancel
- void
- product/category/note changes
- settings changes
- payment method changes
- branch changes

### Step 6: Real-Time Readiness

When API writes land, publish events:

- `order.created`
- `order.updated`
- `order.paid`
- `order.cancelled`
- `order.voided`
- `kitchen.status_changed`
- `catalog.updated`

Use those events for Stage 3 SSE/WebSocket.

## Backward Compatibility

- Keep current JSON import/export until PostgreSQL import tools exist.
- Add a one-time JSON-to-Postgres migration script.
- Keep demo mode seeded from `src/lib/seed.ts`.
- Warn users when running demo mode in production.

## Acceptance Criteria

- Two devices logged into the same branch see the same orders.
- Kitchen board updates without localStorage sharing.
- Reports come from server data only.
- Cancel/void permission checks run on the server.
- Payment completion cannot be forged from frontend state.
- Audit logs record all important writes.
