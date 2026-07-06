# iCHEF Public Feature Mapping for VietOrder

## Scope and Source Rules

This document maps public iCHEF POS feature descriptions to VietOrder target pages, APIs, and database tables. It is a planning artifact only.

Allowed inputs:

- Public iCHEF feature descriptions.
- User-provided sanitized screenshots.
- User-provided sanitized CSV or Excel exports.
- User-provided manually written feature notes.

Forbidden inputs:

- iCHEF credentials.
- Private authenticated iCHEF backoffice pages.
- Scraped private iCHEF data.
- Real customer, employee, invoice, or sales data in the repository.

Public sources reviewed:

- iCHEF POS specification: https://www.ichefpos.com/specification
- iCHEF interface flow: https://www.ichefpos.com/interface-flow/detail
- iCHEF support POS overview: https://support.ichefpos.com/?lang=en&page_id=22168
- iCHEF basic operations: https://support.ichefpos.com/?lang=en&p=17955
- iCHEF Sales and Reports support category: https://support.ichefpos.com/?cat=96988352&lang=en

## Current VietOrder Baseline

Already present or recently planned:

- POS ordering routes: `/pos`, `/menu`, `/menu/:branchId`.
- Order and kitchen routes: `/orders`, `/orders/:id`, `/kitchen`.
- Admin routes: `/admin/products`, `/admin/categories`, `/admin/product-notes`, `/admin/settings`.
- Reports: `/dashboard`, `/reports/daily`, `/reports/products`.
- API foundation: auth, catalog, note groups/items, order creation, kitchen status, checkout, cancel, void, reports, CSV export, print jobs, SSE, audit logs.
- Tables already in Prisma: `organizations`, `branches`, `users`, `user_branch_roles`, `product_categories`, `products`, `modifier_groups`, `modifier_items`, `product_modifier_groups`, `orders`, `order_items`, `order_item_modifiers`, `payments`, `payment_method_settings`, `daily_closings`, `audit_logs`, `idempotency_keys`, `order_events`, `print_jobs`, `client_devices`, `client_sync_logs`, `integration_credentials`.

## Requirements Matrix

| Area | Feature | iCHEF public feature basis | VietOrder target | Priority |
|---|---|---|---|---|
| POS operation | Queue and waiting | Wait list and pre-ordering are described in public support topics. | Add queue board and waiting order flow. | Phase 2 |
| POS operation | Takeout | Public iCHEF pages describe takeout orders, pickup details, service charge, and flexible payment timing. | Improve `/pos` and `/orders` takeout queue, pickup number, scheduled pickup. | MVP |
| POS operation | Table management | Basic operations describe table setup and dine-in table selection. | Add floors, table layout, table status, merge/change table. | Phase 2 |
| POS operation | Ordering | Public spec includes item ordering, pictures, menu pages, search, fast notes, and item price adjustment. | Keep `/pos`; add search, menu layout, variable item price guard. | MVP |
| POS operation | Modifiers | Public spec includes product notes, price-change notes, mapping notes to products. | Extend `/admin/product-notes`; add modifier analytics. | MVP |
| POS operation | Printing | Public spec includes kitchen, receipt, cancellation, table-change, label, category printer, and printer status. | Extend print jobs, printer routing, MC-Print3 configs. | Phase 2 |
| POS operation | Kitchen and meal status | Public spec includes order status, served/not paid, paid, reprint kitchen copy, status changes. | Extend `/kitchen` and `/orders/:id` item-level status. | MVP |
| POS operation | Cashier | Public spec includes cash, card, authorization lock, change suggestion, amount preview, item payment, split bill. | Extend checkout module. | MVP |
| POS operation | Discounts | Public spec includes automatic and manual discounts by time, people count, dine-in/takeout, item. | Add discount rules and authorization. | Phase 2 |
| POS operation | Split bill | Public spec and interface page describe split by item, people, mixed methods, and clear itemized view. | Add `/orders/:id/split-bill`. | Phase 3 |
| POS operation | Closing | Public spec includes subtotal transfer, closed account calculation, cash over/short, daily sales record. | Add shift closing and cash drawer. | Phase 2 |
| POS operation | Customer/member management | Public analytics include customer analysis; interface page mentions staff, not member CRM. | Add minimal customer/member profile only after privacy model is ready. | Future |
| Reports | Realtime overview | Public analytics spec includes instant overview, revenue, customer count, table turnover, popularity ranking. | Extend `/dashboard`. | MVP |
| Reports | Business analysis | Public analytics spec includes operations analysis, average revenue, customer count, billing price, table turnover. | Add `/reports/business`. | Phase 2 |
| Reports | Product sales analysis | Public analytics spec includes item/category/set sales trend, order rate, dine-in/takeout ratio. | Extend `/reports/products`. | MVP |
| Reports | Modifier analysis | Public analytics spec includes note click counts and price increase/decrease. | Add `/reports/modifiers`. | Phase 2 |
| Reports | Sales ranking | Public analytics spec includes product/category ranking by quantity, amount, and changes. | Add ranking tab in `/reports/products`. | Phase 2 |
| Reports | Visitor analysis | Public analytics spec includes customer count, dine-in/takeout ratio, group size. | Add `/reports/visitors`. | Phase 3 |
| Reports | Discount analysis | Public analytics spec includes discount totals, ratio, trend, item discounts. | Add `/reports/discounts`. | Phase 2 |
| Reports | Shift closing | Public support describes shift/daily closing records visible in backend. | Add `/reports/closings`. | Phase 2 |
| Reports | Revenue and cash over/short | Public analytics spec includes revenue and shortage records. | Add cash drawer and over/short report. | Phase 2 |
| Reports | Checkout and void records | Public analytics spec includes payment, invalidation, write-off records. | Extend `/reports/daily` and add `/reports/payments`. | MVP |
| Reports | Staff management | Public spec includes employee ID, authorization records, clock-in/out. | Add staff operation reports and attendance later. | Phase 3 |
| Reports | Custom date/time filters | Public analytics spec includes day/week/month, specific weeks/hours, customer group, dine-in/takeout. | Standardize report filter component. | MVP |
| Reports | Customer/member analysis | Public analytics spec includes customer analysis; member CRM requires privacy controls. | Add anonymized customer analytics first. | Future |
| Settings | Products | Public basic operations describe category and item creation. | Existing `/admin/products`. | MVP |
| Settings | Categories | Public basic operations describe category creation. | Existing `/admin/categories`. | MVP |
| Settings | Product images | Public spec includes item/set meal picture. | Existing image URL/upload flow, needs asset storage hardening. | MVP |
| Settings | Combo products | Public spec includes set meal settings. | Add combo builder. | Phase 3 |
| Settings | Modifiers | Public spec includes product notes and price-change notes. | Existing `/admin/product-notes`. | MVP |
| Settings | Variable price modifiers | Public spec includes price-change notes. | Add price delta and required/single/multi validation. | MVP |
| Settings | Menu layout | Public basic operations describe menu tabs and menu grid. | Add `/admin/menu-layout`. | Phase 2 |
| Settings | Tables and floors | Public basic operations describe table setup. | Add `/admin/tables`. | Phase 2 |
| Settings | Printers | Public spec includes category printer and kitchen/receipt split settings. | Add `/admin/printers`. | Phase 2 |
| Settings | Workflow alerts | Public spec includes waiting time and stay time warnings. | Add `/admin/workflow-alerts`. | Phase 3 |
| Settings | Discount rules | Public spec includes discount modules and authorization. | Add `/admin/discounts`. | Phase 2 |
| Settings | Service charge | Public spec includes service charge and tax settings. | Add `/admin/taxes-and-charges`. | Phase 2 |
| Settings | Tax rules | Public spec includes taxable, zero tax, tax exempt. | Add tax rule tables and checkout calculation. | Phase 2 |
| Settings | Payment methods | Public spec includes cash, card, and other payment settings with authorization. | Existing payment method module; extend authorization. | MVP |
| Settings | Accounts and permissions | Public spec includes employee accounts, backend/iPad authorization, operation records. | Existing users/roles; expand permission matrix. | MVP |
| Settings | Device binding | Public spec includes iPad binding and hardware designation. | Add device registration and binding. | Phase 2 |
| Settings | Offline operation | Public spec includes offline payment, receipt, multi-machine interlock, ordering. | Extend offline queue and conflict handling. | Phase 3 |

## Route Matrix

| Feature | Proposed route | Notes |
|---|---|---|
| Queue | `/queue`, `/orders?status=queued` | Staff queue for waiting and scheduled pickup. |
| Takeout | `/pos?mode=takeout`, `/orders?type=takeout` | Already partially covered by order type. |
| Table management | `/floor`, `/admin/tables` | Floor/table editor and live service floor. |
| Ordering | `/pos`, `/menu`, `/menu/:branchId` | Staff and public QR ordering. |
| Modifiers | `/admin/product-notes`, `/reports/modifiers` | Settings and analytics. |
| Printing | `/admin/printers`, `/print-jobs` | Admin route plus ops monitor. |
| Kitchen status | `/kitchen`, `/orders/:id` | Item-level status should be added. |
| Cashier | `/orders/:id/checkout` | Could be modal route or nested route. |
| Discounts | `/admin/discounts`, `/orders/:id/discounts`, `/reports/discounts` | Rule setup, application, analytics. |
| Split bill | `/orders/:id/split-bill` | Phase 3. |
| Closing | `/closing`, `/reports/closings` | Shift closing and daily closing. |
| Customer/member | `/admin/members`, `/members/:id`, `/reports/members` | Future, privacy-gated. |
| Realtime overview | `/dashboard` | Existing. |
| Business analysis | `/reports/business` | Phase 2. |
| Product sales | `/reports/products` | Existing. |
| Sales ranking | `/reports/products?tab=ranking` | Phase 2. |
| Visitor analysis | `/reports/visitors` | Phase 3. |
| Payment and void records | `/reports/payments`, `/reports/daily` | MVP plus Phase 2 detail. |
| Staff management | `/admin/users`, `/reports/staff`, `/attendance` | Phase 3 attendance. |
| Menu layout | `/admin/menu-layout` | Phase 2. |
| Taxes and charges | `/admin/taxes-and-charges` | Phase 2. |
| Device binding | `/admin/devices` | Phase 2. |
| Offline queue | `/admin/devices/:id/sync`, `/sync-status` | Phase 3. |

## API Matrix

| Feature | Proposed API endpoints | Priority |
|---|---|---|
| Queue | `GET /api/orders?status=QUEUED`, `PATCH /api/orders/:id/queue` | Phase 2 |
| Takeout | `POST /api/orders`, `PATCH /api/orders/:id/pickup`, `GET /api/orders?orderType=TAKEOUT` | MVP |
| Table management | `GET/POST/PATCH/DELETE /api/floors`, `GET/POST/PATCH/DELETE /api/tables`, `PATCH /api/orders/:id/table` | Phase 2 |
| Ordering | `POST /api/orders`, `GET /api/products`, `GET /api/public/menu` | MVP |
| Modifiers | `GET/POST/PATCH/DELETE /api/modifier-groups`, `GET/POST/PATCH/DELETE /api/modifier-items` | MVP |
| Printing | `GET/POST/PATCH /api/print-jobs`, `GET/POST/PATCH/DELETE /api/printers`, `POST /api/print-jobs/:id/retry` | Phase 2 |
| Kitchen status | `GET /api/kitchen/orders`, `PATCH /api/kitchen/orders/:id/status`, `PATCH /api/order-items/:id/status` | MVP |
| Cashier | `POST /api/orders/:id/checkout`, `GET /api/payment-methods` | MVP |
| Discounts | `GET/POST/PATCH/DELETE /api/discount-rules`, `POST /api/orders/:id/discounts` | Phase 2 |
| Split bill | `POST /api/orders/:id/split-bill`, `POST /api/orders/:id/payments` | Phase 3 |
| Closing | `POST /api/shift-closings`, `GET /api/shift-closings`, `POST /api/daily-closings` | Phase 2 |
| Members | `GET/POST/PATCH /api/members`, `GET /api/reports/members` | Future |
| Reports overview | `GET /api/dashboard/daily`, `GET /api/reports/business` | MVP/Phase 2 |
| Product reports | `GET /api/reports/products`, `GET /api/reports/products.csv` | MVP |
| Modifier reports | `GET /api/reports/modifiers`, `GET /api/reports/modifiers.csv` | Phase 2 |
| Discount reports | `GET /api/reports/discounts`, `GET /api/reports/discounts.csv` | Phase 2 |
| Payment/void reports | `GET /api/reports/payments`, `GET /api/reports/voids` | MVP |
| Staff reports | `GET /api/reports/staff-actions`, `GET /api/attendance` | Phase 3 |
| Menu layout | `GET/PUT /api/menu-layouts/:branchId` | Phase 2 |
| Device binding | `GET/POST/PATCH /api/devices`, `POST /api/devices/:id/bind`, `POST /api/devices/:id/unbind` | Phase 2 |
| Offline sync | `POST /api/sync/orders`, `GET /api/sync/status`, `POST /api/sync/retry` | Phase 3 |

## Database Table Mapping

| Feature | Existing tables | Proposed tables |
|---|---|---|
| Queue | `orders`, `order_events` | `order_queue_entries` if queue needs separate priority/ETA state. |
| Takeout | `orders`, `print_jobs` | Add `pickup_number`, `scheduled_pickup_at` columns or `order_fulfillment_details`. |
| Table management | `branches`, `orders` | `floor_areas`, `dining_tables`, `table_sessions`, `table_transfers`. |
| Ordering | `products`, `orders`, `order_items` | Existing enough for MVP. |
| Modifiers | `modifier_groups`, `modifier_items`, `product_modifier_groups`, `order_item_modifiers` | Existing enough for MVP; add `modifier_usage_daily` materialized rollups later. |
| Printing | `print_jobs` | `printers`, `printer_routes`, `printer_status_events`. |
| Kitchen status | `orders`, `order_events` | Add `order_item_status_events` for item-level kitchen progress. |
| Cashier | `payments`, `payment_method_settings`, `orders` | Add `cash_drawers`, `cash_movements`. |
| Discounts | `orders`, `payments` | `discount_rules`, `order_discounts`, `discount_authorizations`. |
| Split bill | `payments`, `orders`, `order_items` | `bill_splits`, `bill_split_items`, `bill_split_payments`. |
| Closing | `daily_closings`, `payments` | `shift_closings`, `cash_drawer_counts`, `cash_movements`. |
| Members | None | `members`, `member_contacts`, `member_tags`, `member_order_links`, with privacy controls. |
| Reports | `orders`, `order_items`, `payments`, `audit_logs` | Optional report rollup tables after volume grows. |
| Staff | `users`, `user_branch_roles`, `audit_logs` | `attendance_records`, `authorization_events`. |
| Menu layout | `product_categories`, `products` | `menu_pages`, `menu_tiles`. |
| Taxes and charges | `payment_method_settings`, `orders` | `tax_rules`, `service_charge_rules`, `order_tax_lines`. |
| Devices/offline | `client_devices`, `client_sync_logs`, `idempotency_keys` | `device_bindings`, `device_status_events`, `sync_conflicts`. |

## Security Requirements

- Never store third-party credentials for iCHEF or any private POS provider.
- Never scrape private iCHEF backoffice pages.
- Do not commit real customer, employee, invoice, payment, or sales data.
- Sanitize screenshots and exports before attaching them to issues or tests.
- Audit admin changes, payment actions, checkout, cancellation, void, discount override, service charge override, printer changes, and permission changes.
- Enforce role-based permissions in API code, not only in the UI.
- Separate HQ owner privileges from branch owner privileges.
- Use idempotency keys for order creation and offline sync.
- Use CSV injection protections on all exports.
- Mask sensitive member/customer fields in logs and exports.

## GitHub Issue List

Create these implementation issues when the team is ready:

1. Add queue and scheduled pickup flow.
2. Add floor and table management module.
3. Add menu layout editor with tabs and tile ordering.
4. Add printer device settings and category routing.
5. Add item-level kitchen status and reprint kitchen copy.
6. Add discount rules engine and authorization checks.
7. Add service charge and tax rule engine.
8. Add shift closing, cash drawer, cash over/short.
9. Add payment and void record report.
10. Add modifier usage and modifier revenue report.
11. Add product/category sales ranking report.
12. Add visitor and group-size analytics.
13. Add split bill flow by item, people, and mixed methods.
14. Add staff attendance and authorization record reports.
15. Add device binding and device status monitoring.
16. Add offline sync conflict resolution dashboard.
17. Add member/customer module with privacy requirements.
18. Add sanitized import templates for iCHEF-like exports.

## Implementation Phases

### MVP

- Keep current POS, QR menu, orders, kitchen, checkout, notes, payments, reports, CSV export, branch isolation, and audit logs stable.
- Close gaps in payment/void records, modifier price handling, and report filters.

### Phase 2

- Backoffice expansion: tables/floors, menu layout, printers, discounts, taxes/service charge, device binding.
- Reporting expansion: business analysis, modifier analysis, discount analysis, sales ranking, closing, payment/void details.

### Phase 3

- Split bill, attendance, staff operation reports, visitor analysis, offline conflict resolution, item-level kitchen workflow.

### Future

- Customer/member CRM and analysis.
- Inventory/vendor modules.
- Certified third-party integrations after provider approval.
