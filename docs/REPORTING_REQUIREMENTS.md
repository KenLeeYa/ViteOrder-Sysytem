# VietOrder Reporting Requirements

## Purpose

Define reporting requirements based on public restaurant POS reporting patterns and public iCHEF reporting descriptions. Reports must be branch-scoped and safe for sanitized development data only.

## Global Report Rules

- Every report must accept branch scope.
- HQ owner can select one branch, multiple branches, or all branches.
- Branch users can only see their signed-in branch.
- Filters should support today, yesterday, week, month, custom date range, and custom time window.
- CSV export must escape formula-like values.
- Reports must never expose raw customer personal data unless the future member module explicitly grants permission.
- All report export actions should be audit logged.

## Realtime Overview

Route:

- `/dashboard`

API:

- `GET /api/dashboard/daily`
- `GET /api/reports/overview`

Tables:

- `orders`, `order_items`, `payments`, `branches`, `order_events`.

Metrics:

- Net revenue.
- Gross sales.
- Discount amount.
- Service charge.
- Tax.
- Order count.
- Average order value.
- Open orders.
- Ready kitchen orders.
- Product/category popularity.
- Dine-in/takeout/delivery mix.

Priority:

- MVP.

## Business Analysis

Route:

- `/reports/business`

API:

- `GET /api/reports/business`
- `GET /api/reports/business.csv`

Tables:

- `orders`, `payments`, `daily_closings`.
- Future: `shift_closings`, `cash_movements`, `dining_tables`.

Metrics:

- Revenue by day/week/month.
- Same-period comparison.
- Average daily revenue.
- Customer count when table/customer-count data exists.
- Average ticket.
- Table turnover when table sessions exist.
- Discount total.

Priority:

- Phase 2.

## Product Sales Analysis

Route:

- `/reports/products`

API:

- `GET /api/reports/products`
- `GET /api/reports/products.csv`

Tables:

- `orders`, `order_items`, `products`, `product_categories`.

Metrics:

- Quantity sold.
- Revenue.
- Average item price.
- Category share.
- Item share within category.
- Dine-in/takeout/delivery split.
- Trend by day/hour.
- Product ranking.

Priority:

- MVP.

## Modifier Analysis

Route:

- `/reports/modifiers`

API:

- `GET /api/reports/modifiers`
- `GET /api/reports/modifiers.csv`

Tables:

- `order_item_modifiers`, `modifier_groups`, `modifier_items`, `order_items`, `orders`.

Metrics:

- Modifier item count.
- Modifier group count.
- Price delta total.
- Product-level modifier usage.
- Required vs optional modifier completion.
- Modifier ratio per product.

Priority:

- Phase 2.

## Sales Ranking

Route:

- `/reports/products?tab=ranking`

API:

- `GET /api/reports/sales-ranking`
- `GET /api/reports/sales-ranking.csv`

Tables:

- `orders`, `order_items`, `products`, `product_categories`.

Metrics:

- Product quantity ranking.
- Product revenue ranking.
- Category quantity ranking.
- Category revenue ranking.
- Ranking change vs previous period.
- Click/order rate when menu click tracking is added.

Priority:

- Phase 2.

## Visitor Analysis

Route:

- `/reports/visitors`

API:

- `GET /api/reports/visitors`
- `GET /api/reports/visitors.csv`

Tables:

- Existing: `orders`.
- Proposed: `table_sessions`, `order_guest_counts`, `member_order_links`.

Metrics:

- Guest count.
- Group-size distribution.
- Dine-in/takeout/delivery ratio.
- Weekend vs weekday guest count.
- Average guest count by hour.

Priority:

- Phase 3.

## Discount Analysis

Route:

- `/reports/discounts`

API:

- `GET /api/reports/discounts`
- `GET /api/reports/discounts.csv`

Tables:

- Existing: `orders`, `payments`, `audit_logs`.
- Proposed: `discount_rules`, `order_discounts`, `discount_authorizations`.

Metrics:

- Total discount.
- Discount ratio to net revenue.
- Discount by rule.
- Discount by staff authorization.
- Manual discount count.
- Product-level discount amount.
- Discount trend.

Priority:

- Phase 2.

## Shift Closing

Route:

- `/closing`
- `/reports/closings`

API:

- `POST /api/shift-closings`
- `GET /api/shift-closings`
- `GET /api/reports/closings.csv`

Tables:

- Existing: `daily_closings`.
- Proposed: `shift_closings`, `cash_drawers`, `cash_drawer_counts`.

Metrics:

- Closing operator.
- Closing time.
- Expected cash.
- Actual cash.
- Cash over/short.
- Payment method totals.
- Receipt count.
- Void count.

Priority:

- Phase 2.

## Revenue and Cash Over/Short

Route:

- `/reports/cash`

API:

- `GET /api/reports/cash`
- `GET /api/reports/cash.csv`

Tables:

- `payments`, `daily_closings`.
- Future: `cash_movements`, `shift_closings`.

Metrics:

- Cash sales.
- Cash refunds/voids.
- Cash drawer open amount.
- Cash paid in/out.
- Expected cash.
- Actual cash.
- Over/short amount.

Priority:

- Phase 2.

## Checkout and Void Records

Route:

- `/reports/payments`
- `/reports/voids`

API:

- `GET /api/reports/payments`
- `GET /api/reports/voids`
- `GET /api/reports/payments.csv`
- `GET /api/reports/voids.csv`

Tables:

- `orders`, `payments`, `audit_logs`, `order_events`.

Metrics:

- Payment time.
- Payment method.
- Amount.
- Reference number.
- Checkout operator.
- Void/cancel reason.
- Void operator.
- Original payment time.

Priority:

- MVP for base payment and void data.
- Phase 2 for dedicated reporting pages.

## Staff Management Reports

Route:

- `/reports/staff`
- `/attendance`

API:

- `GET /api/reports/staff-actions`
- `GET /api/attendance`

Tables:

- Existing: `users`, `audit_logs`.
- Proposed: `attendance_records`, `authorization_events`.

Metrics:

- Login/logout.
- Discount override.
- Void/cancel.
- Checkout.
- Closing.
- Printer setting changes.
- Clock-in/out.

Priority:

- Phase 3.

## Customer/Member Analysis

Route:

- `/reports/members`

API:

- `GET /api/reports/members`

Tables:

- Proposed: `members`, `member_order_links`.

Privacy requirements:

- Do not store real member data in repository fixtures.
- Mask phone/email by default.
- Add export permission separate from view permission.

Priority:

- Future.
