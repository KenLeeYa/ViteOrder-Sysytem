import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createApiRuntime } from "./server/apiRuntime.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const distDir = join(root, "dist");
const dataDir = join(root, "data");
const dataFile = join(dataDir, "vietorder-data.json");
const port = Number(process.env.PORT || 4175);
const host = process.env.HOST || "0.0.0.0";
const HEADQUARTERS_STORE_ID = "store-vietorder-demo";
const MAX_REQUEST_BODY_BYTES = Number(process.env.VIETORDER_MAX_BODY_BYTES || 2_000_000);
const RATE_LIMIT_WINDOW_MS = Number(process.env.VIETORDER_RATE_LIMIT_WINDOW_MS || 60_000);
const RATE_LIMIT_MAX = Number(process.env.VIETORDER_RATE_LIMIT_MAX || 180);
const ALLOW_UNSIGNED_WEBHOOKS = process.env.VIETORDER_ALLOW_UNSIGNED_WEBHOOKS === "true";
const API_VERSION = process.env.VIETORDER_API_VERSION || "0.1.0-phase3-scaffold";
const JSON_BODY_METHODS = new Set(["POST", "PUT", "PATCH"]);
const rateBuckets = new Map();

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function securityHeaders(request) {
  const protocol = request.headers["x-forwarded-proto"] || (request.socket?.encrypted ? "https" : "http");
  const headers = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https: http:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  };
  if (protocol === "https") headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  return headers;
}

function withSecurityHeaders(request, headers = {}) {
  return { ...securityHeaders(request), ...corsHeaders(request), ...headers };
}

function allowedCorsOrigins(request) {
  return new Set([
    requestOrigin(request),
    process.env.APP_URL,
    ...(process.env.CORS_ORIGIN || "").split(","),
  ].filter(Boolean).map((origin) => origin.trim()));
}

function corsHeaders(request) {
  const origin = request.headers.origin;
  if (!origin || !allowedCorsOrigins(request).has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
  };
}

function isCorsOriginAllowed(request) {
  const origin = request.headers.origin;
  return !origin || allowedCorsOrigins(request).has(origin);
}

function clientIp(request) {
  return String(request.headers["x-forwarded-for"] || request.socket?.remoteAddress || "unknown").split(",")[0].trim();
}

function logSecurityEvent(request, event, details = {}) {
  console.warn(JSON.stringify({
    level: "warn",
    requestId: request.requestId || "unknown",
    event,
    ip: clientIp(request),
    method: request.method,
    path: new URL(request.url || "/", `http://${request.headers.host || "localhost"}`).pathname,
    ...details,
    at: new Date().toISOString(),
  }));
}

function rateLimitKey(request) {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  return `${clientIp(request)}:${url.pathname.split("/").slice(0, 3).join("/")}`;
}

function isRateLimited(request) {
  const now = Date.now();
  const key = rateLimitKey(request);
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX;
}

function isSameOriginRequest(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  const expected = requestOrigin(request);
  return origin === expected;
}

async function readBody(request, limit = MAX_REQUEST_BODY_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) {
      const error = new Error("Request body too large");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function readJsonBody(request) {
  const body = await readBody(request);
  return body ? JSON.parse(body) : {};
}

function hasJsonContentType(request) {
  const contentType = String(request.headers["content-type"] || "").toLowerCase();
  return contentType.includes("application/json") || contentType.includes("+json");
}

async function readJsonApiBody(request) {
  if (request.cachedJsonBody !== undefined) return request.cachedJsonBody;
  const contentLength = Number(request.headers["content-length"] || 0);
  const hasBody = contentLength > 0 || Boolean(request.headers["transfer-encoding"]);
  if (JSON_BODY_METHODS.has(request.method || "") && hasBody && !hasJsonContentType(request)) {
    const error = new Error("Unsupported content type");
    error.statusCode = 415;
    throw error;
  }
  try {
    request.cachedJsonBody = await readJsonBody(request);
    return request.cachedJsonBody;
  } catch (error) {
    if (error?.statusCode) throw error;
    const apiError = new Error("Invalid JSON");
    apiError.statusCode = 400;
    throw apiError;
  }
}

async function sendJson(request, response, status, body) {
  response.writeHead(status, withSecurityHeaders(request, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  }));
  response.end(JSON.stringify(body));
  return true;
}

async function sendApiResponse(request, response, status, body = {}) {
  return sendJson(request, response, status, {
    requestId: request.requestId || "unknown",
    ...body,
  });
}

async function sendApiError(request, response, status, code, message, details) {
  const error = {
    code,
    message,
    requestId: request.requestId || "unknown",
  };
  if (details !== undefined) error.details = details;
  return sendJson(request, response, status, { error });
}

async function sendApiOptions(request, response) {
  if (!isCorsOriginAllowed(request)) {
    logSecurityEvent(request, "cors_preflight_blocked", { origin: request.headers.origin });
    await sendApiError(request, response, 403, "FORBIDDEN_ORIGIN", "This origin is not allowed.");
    return;
  }
  response.writeHead(204, withSecurityHeaders(request, {
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key, X-Request-Id",
    "Access-Control-Max-Age": "600",
    "Cache-Control": "no-store",
  }));
  response.end();
}

async function sendText(request, response, status, body, contentType = "text/plain; charset=utf-8") {
  response.writeHead(status, withSecurityHeaders(request, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
  }));
  response.end(body);
  return true;
}

async function loadData() {
  return JSON.parse(await readFile(dataFile, "utf8"));
}

async function saveData(data) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, JSON.stringify(data), "utf8");
}

function branchDataFile(branchId) {
  const raw = String(branchId || "main");
  if (!isSafeBranchId(raw)) throw new Error("Invalid branch id");
  const safe = sanitizeId(raw);
  return safe === "store-vietorder-demo" || safe === "main" ? dataFile : join(dataDir, `vietorder-data-${safe}.json`);
}

async function loadDataForRequest(request) {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  return JSON.parse(await readFile(branchDataFile(url.searchParams.get("branch")), "utf8"));
}

async function saveDataForRequest(request, data) {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  await mkdir(dataDir, { recursive: true });
  await writeFile(branchDataFile(url.searchParams.get("branch")), JSON.stringify(data), "utf8");
}

function requestOrigin(request) {
  const protocol = request.headers["x-forwarded-proto"] || "http";
  return `${protocol}://${request.headers.host || `localhost:${port}`}`;
}

function createId(prefix) {
  return `${prefix}-${randomUUID()}`;
}

function todayOrderDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date()).replaceAll("-", "");
}

function nextExternalOrderNo(data, platform) {
  const date = todayOrderDate();
  const prefix = platform === "FOODPANDA" ? "FP" : "UB";
  const count = (data.orders || []).filter((order) => order.orderNo?.startsWith(`${prefix}-${date}`)).length + 1;
  return `${prefix}-${date}-${String(count).padStart(4, "0")}`;
}

function printPayload(order, type) {
  const lines = [
    type === "KITCHEN_TICKET" ? "廚房單" : "收據",
    `訂單：${order.orderNo}`,
    `類型：${order.orderType}`,
    `來源：${order.source}`,
    order.tableNo ? `桌號：${order.tableNo}` : "",
    ...order.items.map((item) => `${item.quantity}x ${item.productNameZhSnapshot}${item.note ? ` / ${item.note}` : ""}`),
    order.note ? `備註：${order.note}` : "",
    `金額：${order.finalAmount}`,
  ].filter(Boolean);
  return lines.join("\n");
}

function enqueuePrintJob(data, order, type) {
  data.printJobs ||= [];
  data.printJobs.unshift({
    id: createId("print"),
    storeId: order.storeId,
    orderId: order.id,
    type,
    status: "PENDING",
    payload: printPayload(order, type),
    createdAt: new Date().toISOString(),
  });
}

function firstPendingPrintJob(data, token) {
  const jobs = data.printJobs || [];
  if (token) return jobs.find((job) => job.id === token && job.status === "PENDING");
  return jobs.find((job) => job.status === "PENDING");
}

function completePrintJob(data, id, code) {
  const job = (data.printJobs || []).find((candidate) => candidate.id === id);
  if (!job) return null;
  const success = !code || code === "OK" || String(code).startsWith("2") || String(code).toUpperCase().includes("OK");
  job.status = success ? "PRINTED" : "FAILED";
  job.error = success ? undefined : String(code);
  job.printedAt = new Date().toISOString();
  return job;
}

function numberFrom(...values) {
  for (const value of values) {
    if (value === undefined || value === null || value === "") continue;
    const parsed = Number(String(value).replace(/[$,]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function arrayFrom(...values) {
  for (const value of values) {
    if (Array.isArray(value)) return value;
  }
  return [];
}

function textFrom(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && String(value).trim()) return String(value).trim();
  }
  return "";
}

function sanitizeId(value) {
  return String(value || randomUUID()).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 80);
}

function isSafeBranchId(value) {
  return /^[a-zA-Z0-9_-]{1,80}$/.test(String(value || ""));
}

function expectedStoreIdForBranch(branchId) {
  const raw = String(branchId || "main");
  if (!isSafeBranchId(raw)) return "";
  return raw === "main" ? HEADQUARTERS_STORE_ID : raw;
}

function validateAppDataPayload(data, branchId) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  if (!data.store || typeof data.store.id !== "string") return false;
  if (data.store.id !== expectedStoreIdForBranch(branchId)) return false;
  return ["orders", "payments", "products", "categories", "users"].every((key) => Array.isArray(data[key]));
}

function externalPlatformFromPath(pathname) {
  if (pathname.includes("foodpanda")) return "FOODPANDA";
  if (pathname.includes("ubereats")) return "UBEREATS";
  return null;
}

function verifyWebhookSecret(data, platform, request) {
  const integration = (data.integrations || []).find((item) => item.platform === platform);
  if (!integration?.webhookSecret) return ALLOW_UNSIGNED_WEBHOOKS;
  const provided = request.headers["x-vietorder-webhook-secret"] || request.headers["x-webhook-secret"];
  return provided === integration.webhookSecret;
}

function normalizeExternalOrder(data, platform, body) {
  const orderContainer = body.order || body.data || body.resource || body;
  const externalId = textFrom(body.order_id, body.orderId, body.id, body.resource_id, body.resourceId, orderContainer.order_id, orderContainer.orderId, orderContainer.id);
  const externalSafeId = sanitizeId(externalId || `${platform}-${Date.now()}`);
  const rawItems = arrayFrom(body.items, body.order_items, body.cart?.items, orderContainer.items, orderContainer.order_items, orderContainer.cart?.items);
  const items = rawItems.map((item) => {
    const quantity = Math.max(1, Math.trunc(numberFrom(item.quantity, item.qty, item.count, 1)));
    const unitPrice = numberFrom(item.unit_price, item.price, item.base_price, item.amount, item.total_price, item.total / quantity);
    const note = textFrom(item.note, item.notes, item.special_instructions, item.modifier_summary, item.modifiers?.map?.((modifier) => modifier.name || modifier.title).filter(Boolean).join(", "));
    return {
      id: createId("item"),
      productId: textFrom(item.product_id, item.productId, item.sku, item.id) || `external-${platform.toLowerCase()}`,
      productNameZhSnapshot: textFrom(item.name, item.title, item.product_name, item.productName) || `${platform} 外部品項`,
      unitPrice,
      quantity,
      subtotal: numberFrom(item.subtotal, item.total, item.total_price, unitPrice * quantity),
      note: note || undefined,
    };
  });
  const fallbackTotal = numberFrom(body.total, body.order_total, body.totalAmount, orderContainer.total, orderContainer.order_total, orderContainer.total_amount);
  const normalizedItems = items.length > 0 ? items : [{
    id: createId("item"),
    productId: `external-${platform.toLowerCase()}`,
    productNameZhSnapshot: `${platform} 外部訂單`,
    unitPrice: fallbackTotal,
    quantity: 1,
    subtotal: fallbackTotal,
  }];
  const totalAmount = normalizedItems.reduce((sum, item) => sum + item.subtotal, 0) || fallbackTotal;
  const now = new Date().toISOString();
  return {
    id: `external-${platform.toLowerCase()}-${externalSafeId}`,
    storeId: data.store?.id || "store-vietorder-demo",
    orderNo: nextExternalOrderNo(data, platform),
    orderType: "DELIVERY",
    source: platform,
    status: "PENDING",
    note: [
      `${platform} 外部單號：${externalId || externalSafeId}`,
      textFrom(body.note, body.notes, body.customer_note, body.special_instructions, orderContainer.note, orderContainer.notes),
    ].filter(Boolean).join(" / "),
    totalAmount,
    discountAmount: 0,
    finalAmount: totalAmount,
    items: normalizedItems,
    createdAt: now,
    updatedAt: now,
  };
}

function buildMenuPayload(data, platform) {
  const activeCategories = (data.categories || []).filter((category) => category.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const activeProducts = (data.products || []).filter((product) => product.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const activeNotes = new Map((data.productNoteOptions || []).filter((note) => note.isActive).map((note) => [note.id, note]));
  const activeGroups = (data.productNoteGroups || []).filter((group) => group.isActive);
  return {
    platform,
    storeId: data.store?.id,
    generatedAt: new Date().toISOString(),
    categories: activeCategories.map((category) => ({
      id: category.id,
      name: category.nameZh,
      products: activeProducts.filter((product) => product.categoryId === category.id).map((product) => ({
        id: product.id,
        name: product.nameZh,
        price: product.price,
        description: product.description || "",
        imageUrl: product.imageUrl || "",
        modifierGroups: activeGroups.filter((group) => group.productIds.includes(product.id)).map((group) => ({
          id: group.id,
          name: group.name,
          required: group.isRequired,
          selectionMode: group.selectionMode,
          min: group.isRequired ? 1 : 0,
          max: group.selectionMode === "SINGLE" ? 1 : group.noteOptionIds.length,
          options: group.noteOptionIds.map((noteId) => activeNotes.get(noteId)).filter(Boolean).map((note) => ({
            id: note.id,
            name: note.label,
            price: note.priceDelta || 0,
          })),
        })),
      })),
    })),
  };
}

function isScaffoldApiPath(pathname) {
  return [
    "/api/auth",
    "/api/organizations",
    "/api/branches",
    "/api/users",
    "/api/roles",
    "/api/products",
    "/api/categories",
    "/api/modifier-groups",
    "/api/modifier-items",
    "/api/orders",
    "/api/kitchen/orders",
    "/api/reports",
    "/api/sync",
    "/api/public",
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function scaffoldFeatureName(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[1] === "kitchen") return "kitchen API";
  if (parts[1] === "public") return "public QR API";
  return `${parts[1] || "api"} API`;
}

async function sendSseHandshake(request, response) {
  response.writeHead(200, withSecurityHeaders(request, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-store, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
  }));
  response.write(`event: connected\n`);
  response.write(`data: ${JSON.stringify({
    requestId: request.requestId || "unknown",
    version: API_VERSION,
    at: new Date().toISOString(),
  })}\n\n`);

  const heartbeat = setInterval(() => {
    response.write(`event: heartbeat\n`);
    response.write(`data: ${JSON.stringify({ at: new Date().toISOString() })}\n\n`);
  }, 25_000);

  request.on("close", () => clearInterval(heartbeat));
}

async function handleApiScaffold(request, response, url) {
  if (!url.pathname.startsWith("/api/")) return false;

  if (request.method === "OPTIONS") {
    await sendApiOptions(request, response);
    return true;
  }

  if (!isCorsOriginAllowed(request)) {
    logSecurityEvent(request, "cors_request_blocked", { origin: request.headers.origin });
    await sendApiError(request, response, 403, "FORBIDDEN_ORIGIN", "This origin is not allowed.");
    return true;
  }

  if (await productionApiRuntime(request, response, url)) return true;

  if (url.pathname === "/api/health" && request.method === "GET") {
    await sendApiResponse(request, response, 200, {
      ok: true,
      status: "ok",
      mode: process.env.VITE_DATA_MODE || "local",
      database: "not_checked_in_scaffold",
      at: new Date().toISOString(),
    });
    return true;
  }

  if (url.pathname === "/api/version" && request.method === "GET") {
    await sendApiResponse(request, response, 200, {
      name: "VietOrder API",
      version: API_VERSION,
      phase: "backend-api-scaffold",
      node: process.version,
    });
    return true;
  }

  if (url.pathname === "/api/events" && request.method === "GET") {
    await sendSseHandshake(request, response);
    return true;
  }

  if (isScaffoldApiPath(url.pathname)) {
    try {
      if (JSON_BODY_METHODS.has(request.method || "")) await readJsonApiBody(request);
    } catch (error) {
      if (error?.statusCode === 413) {
        await sendApiError(request, response, 413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
        return true;
      }
      if (error?.statusCode === 415) {
        await sendApiError(request, response, 415, "UNSUPPORTED_MEDIA_TYPE", "JSON APIs require application/json.");
        return true;
      }
      await sendApiError(request, response, 400, "INVALID_JSON", "Request body must be valid JSON.");
      return true;
    }

    await sendApiError(
      request,
      response,
      501,
      "API_NOT_IMPLEMENTED",
      `${scaffoldFeatureName(url.pathname)} is documented but not implemented in Phase 3.`,
      { path: url.pathname, method: request.method },
    );
    return true;
  }

  return false;
}

const productionApiRuntime = createApiRuntime({
  sendApiError,
  sendApiResponse,
  readJsonApiBody,
  sendJson,
  logSecurityEvent,
});

async function serveStatic(request, response) {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(url.pathname);
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = normalize(join(distDir, requestedPath));
  if (!filePath.startsWith(distDir)) {
    response.writeHead(403, withSecurityHeaders(request, { "Content-Type": "text/plain; charset=utf-8" }));
    response.end("Forbidden");
    return;
  }

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) throw new Error("Not a file");
    response.writeHead(200, withSecurityHeaders(request, {
      "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
      "Cache-Control": requestedPath === "/index.html" ? "no-store" : "public, max-age=31536000, immutable",
    }));
    response.end(await readFile(filePath));
  } catch {
    response.writeHead(200, withSecurityHeaders(request, {
      "Content-Type": contentTypes[".html"],
      "Cache-Control": "no-store",
    }));
    response.end(await readFile(join(distDir, "index.html")));
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  request.requestId = randomUUID();
  response.setHeader("X-Request-Id", request.requestId);

  if (url.pathname.startsWith("/api/") && isRateLimited(request)) {
    logSecurityEvent(request, "rate_limit_exceeded");
    await sendApiError(request, response, 429, "RATE_LIMITED", "Too many requests.");
    return;
  }

  if (await handleApiScaffold(request, response, url)) return;

  if (url.pathname.startsWith("/api/cloudprnt")) {
    try {
      if (request.method === "POST") {
        const data = await loadData();
        let poll = {};
        try {
          poll = await readJsonBody(request);
        } catch {
          poll = {};
        }

        if (poll.jobToken && poll.statusCode && !String(poll.statusCode).startsWith("2")) {
          completePrintJob(data, poll.jobToken, poll.statusCode);
          await saveData(data);
        }

        const job = firstPendingPrintJob(data, poll.jobToken);
        if (!job) {
          await sendJson(request, response, 200, { jobReady: false });
          return;
        }

        const origin = requestOrigin(request);
        await sendJson(request, response, 200, {
          jobReady: true,
          mediaTypes: ["text/plain"],
          jobToken: job.id,
          deleteMethod: "DELETE",
          jobGetUrl: `${origin}/api/cloudprnt/job/${encodeURIComponent(job.id)}`,
          jobConfirmationUrl: `${origin}/api/cloudprnt/job/${encodeURIComponent(job.id)}`,
        });
        return;
      }

      if (request.method === "GET") {
        const data = await loadData();
        const pathParts = url.pathname.split("/");
        const token = pathParts[3] === "job" ? decodeURIComponent(pathParts[4] || "") : url.searchParams.get("token");

        if (url.searchParams.has("delete")) {
          const job = completePrintJob(data, token, url.searchParams.get("code") || "OK");
          if (!job) {
            await sendJson(request, response, 404, { error: "Print job not found" });
            return;
          }
          await saveData(data);
          await sendText(request, response, 200, "");
          return;
        }

        if (token) {
          const job = firstPendingPrintJob(data, token);
          if (!job) {
            await sendJson(request, response, 404, { error: "Print job not found" });
            return;
          }
          await sendText(request, response, 200, job.payload || "", "text/plain; charset=utf-8");
          return;
        }

        await sendJson(request, response, 200, {
          title: "VietOrder CloudPRNT",
          version: "1.0",
          serverSupport: ["cloudprnt-http"],
        });
        return;
      }

      if (request.method === "DELETE") {
        const data = await loadData();
        const pathParts = url.pathname.split("/");
        const token = pathParts[3] === "job" ? decodeURIComponent(pathParts[4] || "") : url.searchParams.get("token");
        const job = completePrintJob(data, token, url.searchParams.get("code") || "OK");
        if (!job) {
          await sendJson(request, response, 404, { error: "Print job not found" });
          return;
        }
        await saveData(data);
        await sendText(request, response, 200, "");
        return;
      }

      await sendJson(request, response, 405, { error: "Method not allowed" });
    } catch {
      await sendJson(request, response, 404, { error: "No shared data yet" });
    }
    return;
  }

  if (request.url?.startsWith("/api/print-jobs")) {
    if (request.method === "GET") {
      try {
        const data = await loadData();
        const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
        const status = url.searchParams.get("status") || "PENDING";
        const jobs = (data.printJobs || []).filter((job) => !status || job.status === status);
        await sendJson(request, response, 200, jobs);
      } catch {
        await sendJson(request, response, 404, { error: "No shared data yet" });
      }
      return;
    }

    if (request.method === "PATCH") {
      try {
        if (!isSameOriginRequest(request)) {
          logSecurityEvent(request, "cross_origin_print_update_blocked", { origin: request.headers.origin });
          await sendJson(request, response, 403, { error: "Cross-origin print updates are blocked" });
          return;
        }
        const id = decodeURIComponent((request.url || "").split("/").pop() || "");
        const input = await readJsonBody(request);
        const data = await loadData();
        const job = (data.printJobs || []).find((candidate) => candidate.id === id);
        if (!job) {
          await sendJson(request, response, 404, { error: "Print job not found" });
          return;
        }
        job.status = input.status === "FAILED" ? "FAILED" : "PRINTED";
        job.error = input.error || undefined;
        job.printedAt = new Date().toISOString();
        await saveData(data);
        await sendJson(request, response, 200, job);
      } catch (error) {
        await sendJson(request, response, error?.statusCode || 400, { error: error?.statusCode === 413 ? "Request body too large" : "Invalid request" });
      }
      return;
    }

    await sendJson(request, response, 405, { error: "Method not allowed" });
    return;
  }

  if (url.pathname.startsWith("/api/external/menu/")) {
    try {
      const data = await loadData();
      const platformName = url.pathname.split("/")[4]?.toLowerCase();
      const platform = platformName === "foodpanda" ? "FOODPANDA" : platformName === "ubereats" ? "UBEREATS" : null;
      if (!platform) {
        await sendJson(request, response, 404, { error: "Unknown platform" });
        return;
      }
      const payload = buildMenuPayload(data, platform);
      if (request.method === "GET") {
        await sendJson(request, response, 200, payload);
        return;
      }
      if (request.method === "POST" && url.pathname.endsWith("/sync")) {
        const integration = (data.integrations || []).find((item) => item.platform === platform);
        const ready = Boolean(integration?.enabled && integration.menuSyncEnabled && integration.clientId && integration.clientSecret);
        await sendJson(request, response, 200, {
          ok: ready,
          platform,
          message: ready ? "Menu payload is ready for provider API submission." : "Provider credentials or menu sync switch are not complete yet.",
          payload,
        });
        return;
      }
      await sendJson(request, response, 405, { error: "Method not allowed" });
    } catch {
      await sendJson(request, response, 404, { error: "No shared data yet" });
    }
    return;
  }

  if (url.pathname.startsWith("/api/external/")) {
    if (request.method !== "POST") {
      await sendJson(request, response, 405, { error: "Method not allowed" });
      return;
    }
    try {
      const platform = externalPlatformFromPath(url.pathname);
      if (!platform) {
        await sendJson(request, response, 404, { error: "Unknown platform" });
        return;
      }
      const data = await loadData();
      if (!verifyWebhookSecret(data, platform, request)) {
        logSecurityEvent(request, "invalid_or_missing_webhook_secret", { platform });
        await sendJson(request, response, 401, { error: "Invalid webhook secret" });
        return;
      }
      const body = await readJsonBody(request);
      if (platform === "UBEREATS" && body.event_type && !String(body.event_type).toLowerCase().includes("order")) {
        await sendJson(request, response, 200, { ok: true, ignored: true });
        return;
      }
      data.orders ||= [];
      const order = normalizeExternalOrder(data, platform, body);
      const existing = data.orders.find((candidate) => candidate.id === order.id);
      if (existing) {
        await sendJson(request, response, 200, { ok: true, duplicate: true, orderId: existing.id, orderNo: existing.orderNo });
        return;
      }
      data.orders.unshift(order);
      enqueuePrintJob(data, order, "KITCHEN_TICKET");
      await saveData(data);
      await sendJson(request, response, 201, { ok: true, orderId: order.id, orderNo: order.orderNo, source: platform });
    } catch (error) {
      await sendJson(request, response, error?.statusCode || 400, { error: error?.statusCode === 413 ? "Request body too large" : "Invalid external order payload" });
    }
    return;
  }

  if (request.url?.startsWith("/api/data")) {
    if (request.method === "GET") {
      try {
        const body = await readFile(branchDataFile(url.searchParams.get("branch")), "utf8");
        response.writeHead(200, withSecurityHeaders(request, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        }));
        response.end(body);
      } catch {
        await sendJson(request, response, 404, { error: "No shared data yet" });
      }
      return;
    }

    if (request.method === "PUT") {
      try {
        if (!isSameOriginRequest(request)) {
          logSecurityEvent(request, "cross_origin_data_write_blocked", { origin: request.headers.origin });
          await sendJson(request, response, 403, { error: "Cross-origin data writes are blocked" });
          return;
        }
        const data = await readJsonBody(request);
        const branchId = url.searchParams.get("branch");
        if (!validateAppDataPayload(data, branchId)) {
          logSecurityEvent(request, "invalid_data_payload", { branchId: sanitizeId(branchId || "main") });
          await sendJson(request, response, 400, { error: "Invalid branch data payload" });
          return;
        }
        await saveDataForRequest(request, data);
        await sendJson(request, response, 200, { ok: true });
      } catch (error) {
        await sendJson(request, response, error?.statusCode || 400, { error: error?.statusCode === 413 ? "Request body too large" : "Invalid JSON" });
      }
      return;
    }

    await sendJson(request, response, 405, { error: "Method not allowed" });
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    await sendApiError(request, response, 404, "NOT_FOUND", "API endpoint not found.");
    return;
  }

  await serveStatic(request, response);
});

server.listen(port, host, () => {
  console.log(`VietOrder LAN server running at http://${host}:${port}`);
});
