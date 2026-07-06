# VietOrder Backoffice Requirements

## Purpose

Define the target backoffice modules needed for VietOrder to approach iCHEF-like restaurant operations without copying private iCHEF pages or importing real business data.

## Backoffice Navigation

Recommended top-level backoffice groups:

- Dashboard
- Orders
- Products
- Menu Layout
- Notes and Modifiers
- Tables
- Printers
- Discounts
- Taxes and Charges
- Payments
- Reports
- Staff and Permissions
- Devices
- Branch Settings

## Products and Categories

Routes:

- `/admin/products`
- `/admin/categories`
- `/admin/menu-layout`

APIs:

- `GET/POST/PATCH/DELETE /api/products`
- `GET/POST/PATCH/DELETE /api/categories`
- `GET/PUT /api/menu-layouts/:branchId`

Tables:

- Existing: `product_categories`, `products`, `branches`, `organizations`.
- Proposed: `menu_pages`, `menu_tiles`.

Requirements:

- Category CRUD per branch.
- Product CRUD per branch.
- Product image by upload and external URL.
- Active/inactive toggle.
- Sort order.
- Multilingual display names.
- Copy product to another branch.
- Bulk import/export with optional IDs.
- Menu tab/page editor for POS and QR display.

Priority:

- Product/category/image/import/export: MVP.
- Menu layout editor and copy-to-branch: Phase 2.

## Combo Products

Routes:

- `/admin/products/:id/combo`

APIs:

- `GET/POST/PATCH/DELETE /api/combo-products`
- `GET/POST/PATCH/DELETE /api/combo-groups`
- `GET/POST/PATCH/DELETE /api/combo-items`

Tables:

- Proposed: `combo_products`, `combo_groups`, `combo_items`, `combo_price_rules`.

Requirements:

- Create combo parent product.
- Define required and optional combo groups.
- Allow product choice groups with min/max selection.
- Support price deltas per choice.
- Print combo contents clearly on kitchen and receipt copies.

Priority:

- Phase 3.

## Notes and Modifiers

Routes:

- `/admin/product-notes`
- `/reports/modifiers`

APIs:

- `GET/POST/PATCH/DELETE /api/modifier-groups`
- `GET/POST/PATCH/DELETE /api/modifier-items`
- `PATCH /api/products/:id/modifier-groups`
- `GET /api/reports/modifiers`

Tables:

- Existing: `modifier_groups`, `modifier_items`, `product_modifier_groups`, `order_item_modifiers`.

Requirements:

- Single-select and multi-select groups.
- Required/optional validation.
- Min/max selection.
- Price delta per modifier item.
- Group-to-product mapping with collapsed category/product picker.
- Modifier import/export with optional IDs.
- Modifier usage report by quantity and price delta.

Priority:

- Settings: MVP.
- Reports: Phase 2.

## Tables and Floors

Routes:

- `/floor`
- `/admin/tables`

APIs:

- `GET/POST/PATCH/DELETE /api/floors`
- `GET/POST/PATCH/DELETE /api/tables`
- `PATCH /api/orders/:id/table`
- `POST /api/orders/:id/merge`

Tables:

- Proposed: `floor_areas`, `dining_tables`, `table_sessions`, `table_transfers`.

Requirements:

- Floor/area CRUD.
- Table number and seat count.
- Visual table layout.
- Table states: available, seated, ordered, served, paid, needs cleanup.
- Change table.
- Merge orders.
- Table turnover report input.

Priority:

- Phase 2.

## Printers

Routes:

- `/admin/printers`
- `/print-jobs`

APIs:

- `GET/POST/PATCH/DELETE /api/printers`
- `GET/POST/PATCH /api/print-jobs`
- `POST /api/print-jobs/:id/retry`
- `GET /api/printers/:id/status`

Tables:

- Existing: `print_jobs`.
- Proposed: `printers`, `printer_routes`, `printer_status_events`.

Requirements:

- MC-Print3 LAN/Bluetooth planning.
- Kitchen, receipt, label printer types.
- Product/category printer routing.
- Number of copies.
- Reprint kitchen ticket.
- Print cancellation/void copies.
- Printer status and retry.

Priority:

- Print job API: MVP.
- Printer routing and status: Phase 2.

## Workflow Alerts

Routes:

- `/admin/workflow-alerts`
- `/kitchen`

APIs:

- `GET/PUT /api/workflow-alerts`
- `GET /api/kitchen/orders`

Tables:

- Proposed: `workflow_alert_rules`, `workflow_alert_events`.

Requirements:

- Waiting time warning.
- Dine-in/takeout unsubmitted order warning.
- Store stay time warning.
- Scheduled pickup warning.
- Kitchen overdue warning.

Priority:

- Phase 3.

## Discounts

Routes:

- `/admin/discounts`
- `/orders/:id/checkout`
- `/reports/discounts`

APIs:

- `GET/POST/PATCH/DELETE /api/discount-rules`
- `POST /api/orders/:id/discounts`
- `GET /api/reports/discounts`

Tables:

- Proposed: `discount_rules`, `order_discounts`, `discount_authorizations`.

Requirements:

- Manual percent and amount discounts.
- Automatic discount by date/time.
- Discount by order type.
- Discount by people count.
- Discount by product/category.
- Permission lock for discount override.
- Discount report.

Priority:

- Manual checkout discounts: MVP.
- Rule engine: Phase 2.

## Service Charge and Tax Rules

Routes:

- `/admin/taxes-and-charges`
- `/orders/:id/checkout`

APIs:

- `GET/POST/PATCH/DELETE /api/service-charge-rules`
- `GET/POST/PATCH/DELETE /api/tax-rules`

Tables:

- Proposed: `service_charge_rules`, `tax_rules`, `order_tax_lines`.

Requirements:

- Dine-in/takeout service charge rules.
- Calculate before or after discount.
- Product exceptions.
- Taxable, zero tax, tax exempt.
- Audit service charge override.

Priority:

- Phase 2.

## Payment Methods

Routes:

- `/admin/settings`
- `/orders/:id/checkout`

APIs:

- `GET/POST/PATCH/DELETE /api/payment-methods`
- `POST /api/orders/:id/checkout`

Tables:

- Existing: `payment_method_settings`, `payments`.

Requirements:

- Enable/disable per branch.
- POS visibility vs QR visibility.
- Map external platforms to payment methods.
- Authorization per payment method.
- Payment report grouping.

Priority:

- MVP.

## Accounts and Permissions

Routes:

- `/admin/users`
- `/admin/settings`

APIs:

- `GET/POST/PATCH /api/users`
- `GET /api/roles`
- `PUT /api/users/:id/branch-roles`

Tables:

- Existing: `users`, `user_branch_roles`, `audit_logs`.

Requirements:

- HQ owner manages branches.
- Branch owner manages only its branch settings.
- Manager, staff, kitchen role separation.
- Permission locks for delete, void, discount, service charge, payment, closing, printer settings.

Priority:

- MVP for branch role isolation.
- Fine-grained permissions: Phase 2.

## Device Binding and Offline Operation

Routes:

- `/admin/devices`
- `/sync-status`

APIs:

- `GET/POST/PATCH /api/devices`
- `POST /api/devices/:id/bind`
- `POST /api/sync/orders`
- `GET /api/sync/status`

Tables:

- Existing: `client_devices`, `client_sync_logs`, `idempotency_keys`.
- Proposed: `device_bindings`, `device_status_events`, `sync_conflicts`.

Priority:

- Device binding: Phase 2.
- Offline conflict resolution: Phase 3.
