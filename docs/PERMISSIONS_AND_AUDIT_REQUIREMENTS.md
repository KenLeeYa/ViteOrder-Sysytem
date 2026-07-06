# Permissions and Audit Requirements

## Purpose

Define role-based permissions and audit logging for VietOrder operations. These rules must be enforced in API code, not only hidden in the frontend.

## Roles

Existing roles:

- `OWNER`
- `MANAGER`
- `STAFF`
- `KITCHEN`

Required scope distinction:

- HQ owner: organization-level owner for branch setup, all-branch reporting, and global settings.
- Branch owner: owner of one branch only; cannot view or edit HQ identity, HQ-only settings, or other branch reports.

Future optional roles:

- `CASHIER`
- `REPORT_VIEWER`
- `BACKOFFICE_ADMIN`
- `DEVICE_ADMIN`

## Permission Matrix

| Operation | HQ Owner | Branch Owner | Manager | Staff | Kitchen |
|---|---:|---:|---:|---:|---:|
| View own branch POS | Yes | Yes | Yes | Yes | No |
| Create staff order | Yes | Yes | Yes | Yes | No |
| View kitchen board | Yes | Yes | Yes | No | Yes |
| Update kitchen status | Yes | Yes | Yes | No | Yes |
| Checkout order | Yes | Yes | Yes | Yes, if enabled | No |
| Cancel pending order | Yes | Yes | Yes | Yes | No |
| Void completed order | Yes | Yes | Yes | No | No |
| Apply manual discount | Yes | Yes | Yes | Optional | No |
| Override service charge | Yes | Yes | Yes | No | No |
| Edit products | Yes | Yes, own branch | Yes, own branch | No | No |
| Edit modifiers | Yes | Yes, own branch | Yes, own branch | No | No |
| Edit payment methods | Yes | Yes, own branch | No | No | No |
| Edit printers | Yes | Yes, own branch | No | No | No |
| Edit branch profile | Yes | Own branch only | No | No | No |
| Create/delete branches | Yes | No | No | No | No |
| View all-branch reports | Yes | No | No | No | No |
| Export reports | Yes | Optional | Optional | No | No |
| Manage users | Yes | Own branch only | No | No | No |
| Bind devices | Yes | Own branch only | No | No | No |

## Fine-Grained Permission Flags

Add a future `permissions` model or JSON policy for:

- `order.create`
- `order.cancel.pending`
- `order.void.completed`
- `checkout.create`
- `checkout.refund`
- `discount.apply.manual`
- `discount.apply.rule`
- `service_charge.override`
- `product.write`
- `modifier.write`
- `printer.write`
- `payment_method.write`
- `report.view`
- `report.export`
- `branch.write`
- `user.write`
- `device.bind`
- `closing.create`
- `cash_drawer.adjust`

## Audit Events

Audit logs must be created for:

- Login success and failure.
- Product/category create, update, delete, import, export.
- Modifier group/item create, update, delete, import, export.
- Payment method create, update, delete.
- Printer create, update, delete, route change, retry.
- Order create, update, cancel, void.
- Kitchen status change.
- Checkout and payment creation.
- Discount apply/remove/override.
- Service charge/tax override.
- Shift closing and daily closing.
- Cash paid in/out and cash drawer adjustment.
- User create, update, disable, role change.
- Branch create, update, disable.
- Device bind/unbind.
- Report export.
- Offline sync conflict resolution.

## Audit Log Fields

Existing `audit_logs` should continue to capture:

- `organization_id`
- `branch_id`
- `user_id`
- `action`
- `entity_type`
- `entity_id`
- `before_json`
- `after_json`
- `ip_address`
- `user_agent`
- `request_id`
- `created_at`

Add later if needed:

- `risk_level`
- `approval_user_id`
- `device_id`
- `source`
- `correlation_id`

## Security Controls

- Never store iCHEF credentials or third-party POS credentials.
- Do not scrape private backoffice pages.
- Keep real customer, employee, invoice, and sales data out of the repository.
- Store only sanitized screenshots and sanitized imports.
- Require role checks on every write endpoint.
- Use branch scoping in every query.
- Use signed session cookies.
- Use idempotency keys for order creation.
- Validate content type and JSON payloads.
- Escape CSV exports against formula injection.
- Mask sensitive fields in logs.
- Rate-limit authentication and write endpoints.

## PIN and Approval Rules

Current product requirement:

- Pending order cancellation should not require PIN.
- Completed order void should require owner/manager permission and may require PIN depending on store setting.

Future:

- Add approval challenge for discount override, service charge override, cash drawer adjustment, and completed order void.
- Record both requesting user and approving user.

## API Enforcement Checklist

Each protected endpoint must answer these questions:

1. Is the user authenticated?
2. Is the session still active?
3. Is the user active?
4. Does the user have a role in this branch?
5. Is this HQ-only or branch-scoped?
6. Does the request branch match the session branch unless HQ owner has selected all branches?
7. Is the action audit logged?
8. Does the response avoid leaking other branch data?

## Database Needs

Existing:

- `users`
- `user_branch_roles`
- `audit_logs`
- `client_devices`

Proposed:

- `permission_policies`
- `role_permission_overrides`
- `authorization_events`
- `approval_challenges`
- `attendance_records`
