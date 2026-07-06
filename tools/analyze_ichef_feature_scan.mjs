import { readFile, writeFile, mkdir } from "node:fs/promises";

const inputFile = process.argv[2] || "ichef_feature_scan.json";

const modules = [
  { key: "dashboard", name: "Dashboard / realtime overview", route: "/dashboard", api: "/api/dashboard/daily, /api/reports/overview", tables: "orders, payments, order_events", priority: "MVP", keywords: ["dashboard", "overview", "realtime", "summary", "home", "today"] },
  { key: "pos", name: "POS operation", route: "/pos", api: "/api/orders, /api/products, /api/modifier-groups", tables: "orders, order_items, products, modifier_groups", priority: "MVP", keywords: ["pos", "order", "cashier", "checkout", "takeout", "dine", "queue"] },
  { key: "orders", name: "Orders", route: "/orders, /orders/:id", api: "/api/orders, /api/orders/:id/status", tables: "orders, order_items, order_events", priority: "MVP", keywords: ["order", "ticket", "receipt", "status"] },
  { key: "kitchen", name: "Kitchen", route: "/kitchen", api: "/api/kitchen/orders, /api/kitchen/orders/:id/status", tables: "orders, order_items, order_events, print_jobs", priority: "MVP", keywords: ["kitchen", "meal", "preparing", "ready", "serve"] },
  { key: "reports", name: "Reports", route: "/reports/daily", api: "/api/reports/daily, /api/reports/daily.csv", tables: "orders, payments, daily_closings", priority: "MVP", keywords: ["report", "analysis", "sales", "revenue"] },
  { key: "productSales", name: "Product sales analysis", route: "/reports/products", api: "/api/reports/products, /api/reports/products.csv", tables: "order_items, products, product_categories", priority: "MVP", keywords: ["product sales", "item sales", "category", "ranking"] },
  { key: "modifierAnalysis", name: "Modifier analysis", route: "/reports/modifiers", api: "/api/reports/modifiers", tables: "order_item_modifiers, modifier_items, modifier_groups", priority: "Phase 2", keywords: ["modifier", "note", "option", "add-on", "addon"] },
  { key: "checkoutRecords", name: "Checkout records", route: "/reports/payments", api: "/api/reports/payments", tables: "payments, orders, audit_logs", priority: "Phase 2", keywords: ["payment", "checkout", "paid", "cash", "line pay", "jko"] },
  { key: "voidRecords", name: "Void records", route: "/reports/voids", api: "/api/reports/voids", tables: "orders, audit_logs, order_events", priority: "Phase 2", keywords: ["void", "cancel", "refund", "invalid"] },
  { key: "closing", name: "Daily closing", route: "/closing, /reports/closings", api: "/api/daily-closings, /api/shift-closings", tables: "daily_closings, payments, cash_drawers", priority: "Phase 2", keywords: ["closing", "shift", "cash over", "short", "drawer"] },
  { key: "products", name: "Product management", route: "/admin/products", api: "/api/products", tables: "products", priority: "MVP", keywords: ["product", "item", "price", "image"] },
  { key: "categories", name: "Category management", route: "/admin/categories", api: "/api/categories", tables: "product_categories", priority: "MVP", keywords: ["category", "catalog"] },
  { key: "notes", name: "Modifier / note management", route: "/admin/product-notes", api: "/api/modifier-groups, /api/modifier-items", tables: "modifier_groups, modifier_items, product_modifier_groups", priority: "MVP", keywords: ["note", "modifier", "option", "required"] },
  { key: "menuLayout", name: "Menu layout", route: "/admin/menu-layout", api: "/api/menu-layouts/:branchId", tables: "menu_pages, menu_tiles", priority: "Phase 2", keywords: ["menu layout", "layout", "tab", "tile"] },
  { key: "tables", name: "Table / floor management", route: "/floor, /admin/tables", api: "/api/floors, /api/tables", tables: "floor_areas, dining_tables, table_sessions", priority: "Phase 2", keywords: ["table", "floor", "seat", "area"] },
  { key: "printers", name: "Printer settings", route: "/admin/printers", api: "/api/printers, /api/print-jobs", tables: "printers, printer_routes, print_jobs", priority: "Phase 2", keywords: ["printer", "print", "kitchen copy", "receipt"] },
  { key: "discounts", name: "Discounts", route: "/admin/discounts, /reports/discounts", api: "/api/discount-rules, /api/reports/discounts", tables: "discount_rules, order_discounts", priority: "Phase 2", keywords: ["discount", "promotion", "coupon"] },
  { key: "serviceCharge", name: "Service charge", route: "/admin/taxes-and-charges", api: "/api/service-charge-rules", tables: "service_charge_rules, order_service_charges", priority: "Phase 2", keywords: ["service charge", "surcharge"] },
  { key: "tax", name: "Tax settings", route: "/admin/taxes-and-charges", api: "/api/tax-rules", tables: "tax_rules, order_tax_lines", priority: "Phase 2", keywords: ["tax", "vat", "invoice"] },
  { key: "payments", name: "Payment methods", route: "/admin/settings", api: "/api/payment-methods", tables: "payment_method_settings, payments", priority: "MVP", keywords: ["payment method", "cash", "card", "line pay", "jko", "wallet"] },
  { key: "staff", name: "Staff accounts", route: "/admin/users", api: "/api/users, /api/roles", tables: "users, user_branch_roles", priority: "MVP", keywords: ["staff", "employee", "account", "user"] },
  { key: "permissions", name: "Roles and permissions", route: "/admin/users, /admin/settings", api: "/api/users/:id/branch-roles", tables: "user_branch_roles, audit_logs", priority: "MVP", keywords: ["role", "permission", "authorization", "approve"] },
  { key: "devices", name: "Device management", route: "/admin/devices", api: "/api/devices", tables: "client_devices, device_bindings", priority: "Phase 2", keywords: ["device", "ipad", "tablet", "binding", "app update"] },
  { key: "offline", name: "Offline operation", route: "/sync-status", api: "/api/sync/orders, /api/sync/status", tables: "client_sync_logs, idempotency_keys, sync_conflicts", priority: "Phase 3", keywords: ["offline", "sync", "network"] },
  { key: "audit", name: "Security / audit logs", route: "/reports/staff-actions", api: "/api/audit-logs", tables: "audit_logs", priority: "Phase 2", keywords: ["audit", "log", "record", "operation"] },
  { key: "members", name: "Customer / member management", route: "/admin/members, /reports/members", api: "/api/members, /api/reports/members", tables: "members, member_order_links", priority: "Future", keywords: ["member", "customer", "crm", "visitor"] },
  { key: "integrations", name: "External integrations", route: "/admin/integrations", api: "/api/integrations", tables: "integration_credentials", priority: "Future", keywords: ["integration", "foodpanda", "ubereats", "external"] },
];

async function safeRead(path) {
  try {
    return await readFile(path, "utf8");
  } catch {
    return "";
  }
}

async function loadRepoCoverageSource() {
  const appSource = await safeRead("src/App.tsx");
  const serverSource = [
    await safeRead("server.mjs"),
    await safeRead("server/apiRuntime.mjs"),
    await safeRead("docs/openapi.yaml"),
  ].join("\n");
  const schemaSource = await safeRead("prisma/schema.prisma");
  return { appSource, serverSource, schemaSource };
}

function splitTargets(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeRouteTarget(route) {
  const path = route.split("?")[0].replace(/\/$/, "") || "/";
  return path.startsWith("/") ? path.slice(1) : path;
}

function routeExists(route, appSource) {
  const normalized = normalizeRouteTarget(route);
  if (normalized === "") return appSource.includes("<Route index");
  return appSource.includes(`path="${normalized}"`) || appSource.includes(`path='${normalized}'`);
}

function normalizeApiTarget(api) {
  return api
    .replace(/\.csv$/i, "")
    .replace(/\/:[^/]+/g, "")
    .replace(/\/$/, "");
}

function apiExists(api, serverSource) {
  const normalized = normalizeApiTarget(api);
  return serverSource.includes(normalized);
}

function pascalCase(tableName) {
  return tableName
    .split("_")
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join("");
}

function tableExists(table, schemaSource) {
  return schemaSource.includes(`@@map("${table}")`) || schemaSource.includes(`@@map('${table}')`) || schemaSource.includes(`model ${pascalCase(table)}`);
}

function coverageFor(module, repoSource) {
  const routes = splitTargets(module.route).map((target) => ({ target, exists: routeExists(target, repoSource.appSource) }));
  const apis = splitTargets(module.api).map((target) => ({ target, exists: apiExists(target, repoSource.serverSource) }));
  const tables = splitTargets(module.tables).map((target) => ({ target, exists: tableExists(target, repoSource.schemaSource) }));
  const checks = [...routes, ...apis, ...tables];
  const existingCount = checks.filter((check) => check.exists).length;
  const status = existingCount === checks.length
    ? "Covered"
    : existingCount > 0
      ? "Partial"
      : "Missing";
  return {
    status,
    routes,
    apis,
    tables,
    missingRoutes: routes.filter((item) => !item.exists).map((item) => item.target),
    missingApis: apis.filter((item) => !item.exists).map((item) => item.target),
    missingTables: tables.filter((item) => !item.exists).map((item) => item.target),
  };
}

function flattenScan(scan) {
  const records = [];
  for (const page of scan.pages || []) {
    const values = [
      page.title,
      ...(page.headings || []),
      ...(page.navigation || []),
      ...(page.buttons || []),
      ...(page.tabs || []),
      ...(page.links || []).map((link) => `${link.text} ${link.path}`),
      ...(page.formFields || []).map((field) => [field.text, field.name, field.placeholder, field.ariaLabel, field.type].filter(Boolean).join(" ")),
      ...(page.tableHeaders || []).flatMap((table) => table.headers || []),
    ].filter(Boolean);
    for (const value of values) records.push({ page, text: String(value) });
  }
  return records;
}

function matchModule(module, records) {
  const matches = records.filter((record) => module.keywords.some((keyword) => record.text.toLowerCase().includes(keyword.toLowerCase()) || record.page.path?.toLowerCase().includes(keyword.toLowerCase())));
  const pages = [...new Map(matches.map((match) => [match.page.path || match.page.url, match.page])).values()];
  const fields = [...new Set(matches.flatMap((match) => (match.page.formFields || []).map((field) => [field.text, field.name, field.placeholder, field.ariaLabel].filter(Boolean).join(" / "))).filter(Boolean))].slice(0, 40);
  const buttons = [...new Set(matches.flatMap((match) => match.page.buttons || []))].slice(0, 40);
  const columns = [...new Set(matches.flatMap((match) => (match.page.tableHeaders || []).flatMap((table) => table.headers || [])))].slice(0, 60);
  return { matches, pages, fields, buttons, columns };
}

function mdList(values, fallback = "- None observed.") {
  if (!values.length) return fallback;
  return values.map((value) => `- ${value}`).join("\n");
}

function checklist(values) {
  if (!values.length) return "- None.";
  return values.map((value) => `- ${value.exists ? "[x]" : "[ ]"} ${value.target}`).join("\n");
}

function moduleSection(module, observed, coverage) {
  const pageNames = observed.pages.map((page) => `${page.title || "(untitled)"} - ${page.path || page.url}`);
  return `## ${module.name}

Observed iCHEF page names:
${mdList(pageNames)}

Observed fields:
${mdList(observed.fields)}

Observed buttons/actions:
${mdList(observed.buttons)}

Observed table columns:
${mdList(observed.columns)}

Inferred business purpose:
- Supports ${module.name.toLowerCase()} workflows based on visible navigation, headings, fields, buttons, tabs, links, and table headers.

Recommended for VietOrder:
- Target route: \`${module.route}\`
- Target API: \`${module.api}\`
- Suggested database tables: \`${module.tables}\`
- Priority: ${module.priority}

Current VietOrder coverage:
- Status: ${coverage.status}

Route coverage:
${checklist(coverage.routes)}

API coverage:
${checklist(coverage.apis)}

Database table coverage:
${checklist(coverage.tables)}

Missing gap summary:
${mdList([
  ...coverage.missingRoutes.map((item) => `Missing route: ${item}`),
  ...coverage.missingApis.map((item) => `Missing API: ${item}`),
  ...coverage.missingTables.map((item) => `Missing table: ${item}`),
], "- No gaps detected by static comparison.")}

Security/audit requirements:
- Enforce branch-scoped role checks in API code.
- Audit write, export, payment, void, permission, and settings actions where relevant.
- Do not expose customer/member private data or full transaction details in development fixtures.
`;
}

function issueFor(module, observed, coverage) {
  return `## ${module.priority}: ${module.name}

Description:
- Observed ${observed.pages.length} related iCHEF page(s). ${observed.pages.length ? "Use visible page structure as a reference for VietOrder behavior." : "No direct observation yet; this is recommended from the module taxonomy."}
- Current VietOrder coverage status: ${coverage.status}

Acceptance criteria:
- Add or confirm VietOrder route \`${module.route}\`.
- Add or confirm API support \`${module.api}\`.
- Persist data in ${module.tables}.
- Add branch-scoped permission checks.
- Add audit logs for write/export/payment-sensitive actions.
- Close static comparison gaps:
${mdList([
  ...coverage.missingRoutes.map((item) => `Missing route: ${item}`),
  ...coverage.missingApis.map((item) => `Missing API: ${item}`),
  ...coverage.missingTables.map((item) => `Missing table: ${item}`),
], "  - No static gaps detected.")}

Suggested files/routes/APIs:
- Routes: \`${module.route}\`
- APIs: \`${module.api}\`
- Tables: \`${module.tables}\`
`;
}

async function writeDoc(path, title, body) {
  await writeFile(path, `# ${title}\n\n${body.trim()}\n`);
}

async function main() {
  let scan;
  try {
    scan = JSON.parse((await readFile(inputFile, "utf8")).replace(/^\uFEFF/, ""));
  } catch {
    console.error(`${inputFile} was not found or is invalid. Run npm run scan:ichef first, or pass a scan JSON path.`);
    process.exit(1);
  }

  await mkdir("docs", { recursive: true });
  const repoSource = await loadRepoCoverageSource();
  const records = flattenScan(scan);
  const analyzed = modules.map((module) => ({ module, observed: matchModule(module, records), coverage: coverageFor(module, repoSource) }));
  const inventory = [...new Set(records.map((record) => record.text).filter(Boolean))].sort((a, b) => a.localeCompare(b)).slice(0, 600);

  const header = `Generated from \`${inputFile}\`.

Security note:
- Observed means directly visible in the scan JSON.
- Inferred means derived from visible UI structure and module taxonomy.
- Recommended for VietOrder means implementation guidance, not a claim about private iCHEF internals.
- Current VietOrder coverage is a static code comparison against App routes, server/API strings, OpenAPI docs, and Prisma schema. It is a QA aid, not a substitute for manual product testing.
- Credentials, cookies, tokens, storageState, localStorage, sessionStorage, HAR content, and private customer/sales data are not required for this analysis.
`;

  const allSections = analyzed.map(({ module, observed, coverage }) => moduleSection(module, observed, coverage)).join("\n");
  await writeDoc("docs/ICHEF_FEATURE_SCAN_ANALYSIS.md", "iCHEF Feature Scan Analysis", `${header}

Scan metadata:
- Scanned at: ${scan.scannedAt || "Unknown"}
- Start URL: ${scan.startUrl || "Unknown"}
- Final URL: ${scan.finalUrl || "Unknown"}
- Page count: ${scan.pageCount || (scan.pages || []).length || 0}

## Unique Feature Inventory

${mdList(inventory)}

${allSections}`);

  await writeDoc("docs/ICHEF_TO_VIETORDER_MAPPING.md", "iCHEF to VietOrder Mapping", `${header}

| Module | Observed pages | Coverage | VietOrder route | API | Tables | Priority |
|---|---:|---|---|---|---|---|
${analyzed.map(({ module, observed, coverage }) => `| ${module.name} | ${observed.pages.length} | ${coverage.status} | \`${module.route}\` | \`${module.api}\` | \`${module.tables}\` | ${module.priority} |`).join("\n")}
`);

  const byDoc = [
    ["docs/ICHEF_BACKOFFICE_REQUIREMENTS.md", "iCHEF Backoffice Requirements", ["products", "categories", "notes", "menuLayout", "tables", "printers", "discounts", "serviceCharge", "tax", "payments", "staff", "permissions", "devices", "integrations"]],
    ["docs/ICHEF_REPORTING_REQUIREMENTS.md", "iCHEF Reporting Requirements", ["dashboard", "reports", "productSales", "modifierAnalysis", "checkoutRecords", "voidRecords", "closing", "audit", "members"]],
    ["docs/ICHEF_POS_OPERATION_REQUIREMENTS.md", "iCHEF POS Operation Requirements", ["pos", "orders", "kitchen", "checkoutRecords", "voidRecords", "tables", "printers", "offline"]],
    ["docs/ICHEF_SETTINGS_REQUIREMENTS.md", "iCHEF Settings Requirements", ["products", "categories", "notes", "menuLayout", "tables", "printers", "discounts", "serviceCharge", "tax", "payments", "staff", "permissions", "devices"]],
    ["docs/ICHEF_PERMISSIONS_AUDIT_REQUIREMENTS.md", "iCHEF Permissions and Audit Requirements", ["permissions", "audit", "staff", "checkoutRecords", "voidRecords", "discounts", "devices"]],
  ];

  for (const [path, title, keys] of byDoc) {
    await writeDoc(path, title, `${header}

${analyzed.filter(({ module }) => keys.includes(module.key)).map(({ module, observed, coverage }) => moduleSection(module, observed, coverage)).join("\n")}`);
  }

  await writeDoc("docs/ICHEF_GITHUB_ISSUES.md", "iCHEF-Derived GitHub Issues", `${header}

${analyzed.map(({ module, observed, coverage }) => issueFor(module, observed, coverage)).join("\n")}`);

  const gapRows = analyzed
    .filter(({ coverage }) => coverage.status !== "Covered")
    .map(({ module, coverage }) => `| ${module.name} | ${module.priority} | ${coverage.status} | ${[...coverage.missingRoutes, ...coverage.missingApis, ...coverage.missingTables].join("<br>") || "None"} |`);
  await writeDoc("docs/ICHEF_VIETORDER_GAP_QA.md", "iCHEF to VietOrder Gap QA", `${header}

## Summary

| Module | Priority | Coverage | Missing items |
|---|---|---|---|
${gapRows.length ? gapRows.join("\n") : "| All modules | - | Covered | None |"}

## QA Interpretation

- Covered: static comparison found target route, API, and database table references.
- Partial: at least one route, API, or table exists, but some planned pieces are missing.
- Missing: no planned route/API/table references were found in the current codebase.

## Next Step

- Use this file after a real sanitized iCHEF scan to decide which gaps should become implementation issues.
- Do not treat inferred gaps as proof of iCHEF internals; verify against visible user-provided screenshots/exports and product requirements.
`);

  console.log("Generated iCHEF analysis docs.");
}

main();
