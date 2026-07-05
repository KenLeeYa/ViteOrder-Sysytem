import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const distDir = join(root, "dist");
const dataDir = join(root, "data");
const dataFile = join(dataDir, "vietorder-data.json");
const port = Number(process.env.PORT || 4175);
const host = process.env.HOST || "0.0.0.0";

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

async function sendJson(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

async function sendText(response, status, body, contentType = "text/plain; charset=utf-8") {
  response.writeHead(status, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
  });
  response.end(body);
}

async function loadData() {
  return JSON.parse(await readFile(dataFile, "utf8"));
}

async function saveData(data) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, JSON.stringify(data), "utf8");
}

function branchDataFile(branchId) {
  const safe = sanitizeId(branchId || "main");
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

function externalPlatformFromPath(pathname) {
  if (pathname.includes("foodpanda")) return "FOODPANDA";
  if (pathname.includes("ubereats")) return "UBEREATS";
  return null;
}

function verifyWebhookSecret(data, platform, request) {
  const integration = (data.integrations || []).find((item) => item.platform === platform);
  if (!integration?.webhookSecret) return true;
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

async function serveStatic(request, response) {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(url.pathname);
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = normalize(join(distDir, requestedPath));
  if (!filePath.startsWith(distDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) throw new Error("Not a file");
    response.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
      "Cache-Control": requestedPath === "/index.html" ? "no-store" : "public, max-age=31536000, immutable",
    });
    response.end(await readFile(filePath));
  } catch {
    response.writeHead(200, {
      "Content-Type": contentTypes[".html"],
      "Cache-Control": "no-store",
    });
    response.end(await readFile(join(distDir, "index.html")));
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);

  if (url.pathname.startsWith("/api/cloudprnt")) {
    try {
      if (request.method === "POST") {
        const data = await loadData();
        let poll = {};
        try {
          const body = await readBody(request);
          poll = body ? JSON.parse(body) : {};
        } catch {
          poll = {};
        }

        if (poll.jobToken && poll.statusCode && !String(poll.statusCode).startsWith("2")) {
          completePrintJob(data, poll.jobToken, poll.statusCode);
          await saveData(data);
        }

        const job = firstPendingPrintJob(data, poll.jobToken);
        if (!job) {
          await sendJson(response, 200, { jobReady: false });
          return;
        }

        const origin = requestOrigin(request);
        await sendJson(response, 200, {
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
            await sendJson(response, 404, { error: "Print job not found" });
            return;
          }
          await saveData(data);
          await sendText(response, 200, "");
          return;
        }

        if (token) {
          const job = firstPendingPrintJob(data, token);
          if (!job) {
            await sendJson(response, 404, { error: "Print job not found" });
            return;
          }
          await sendText(response, 200, job.payload || "", "text/plain; charset=utf-8");
          return;
        }

        await sendJson(response, 200, {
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
          await sendJson(response, 404, { error: "Print job not found" });
          return;
        }
        await saveData(data);
        await sendText(response, 200, "");
        return;
      }

      await sendJson(response, 405, { error: "Method not allowed" });
    } catch {
      await sendJson(response, 404, { error: "No shared data yet" });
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
        await sendJson(response, 200, jobs);
      } catch {
        await sendJson(response, 404, { error: "No shared data yet" });
      }
      return;
    }

    if (request.method === "PATCH") {
      try {
        const id = decodeURIComponent((request.url || "").split("/").pop() || "");
        const input = JSON.parse(await readBody(request));
        const data = await loadData();
        const job = (data.printJobs || []).find((candidate) => candidate.id === id);
        if (!job) {
          await sendJson(response, 404, { error: "Print job not found" });
          return;
        }
        job.status = input.status === "FAILED" ? "FAILED" : "PRINTED";
        job.error = input.error || undefined;
        job.printedAt = new Date().toISOString();
        await saveData(data);
        await sendJson(response, 200, job);
      } catch {
        await sendJson(response, 400, { error: "Invalid request" });
      }
      return;
    }

    await sendJson(response, 405, { error: "Method not allowed" });
    return;
  }

  if (url.pathname.startsWith("/api/external/menu/")) {
    try {
      const data = await loadData();
      const platformName = url.pathname.split("/")[4]?.toLowerCase();
      const platform = platformName === "foodpanda" ? "FOODPANDA" : platformName === "ubereats" ? "UBEREATS" : null;
      if (!platform) {
        await sendJson(response, 404, { error: "Unknown platform" });
        return;
      }
      const payload = buildMenuPayload(data, platform);
      if (request.method === "GET") {
        await sendJson(response, 200, payload);
        return;
      }
      if (request.method === "POST" && url.pathname.endsWith("/sync")) {
        const integration = (data.integrations || []).find((item) => item.platform === platform);
        const ready = Boolean(integration?.enabled && integration.menuSyncEnabled && integration.clientId && integration.clientSecret);
        await sendJson(response, 200, {
          ok: ready,
          platform,
          message: ready ? "Menu payload is ready for provider API submission." : "Provider credentials or menu sync switch are not complete yet.",
          payload,
        });
        return;
      }
      await sendJson(response, 405, { error: "Method not allowed" });
    } catch {
      await sendJson(response, 404, { error: "No shared data yet" });
    }
    return;
  }

  if (url.pathname.startsWith("/api/external/")) {
    if (request.method !== "POST") {
      await sendJson(response, 405, { error: "Method not allowed" });
      return;
    }
    try {
      const platform = externalPlatformFromPath(url.pathname);
      if (!platform) {
        await sendJson(response, 404, { error: "Unknown platform" });
        return;
      }
      const data = await loadData();
      if (!verifyWebhookSecret(data, platform, request)) {
        await sendJson(response, 401, { error: "Invalid webhook secret" });
        return;
      }
      const body = JSON.parse(await readBody(request) || "{}");
      if (platform === "UBEREATS" && body.event_type && !String(body.event_type).toLowerCase().includes("order")) {
        await sendJson(response, 200, { ok: true, ignored: true });
        return;
      }
      data.orders ||= [];
      const order = normalizeExternalOrder(data, platform, body);
      const existing = data.orders.find((candidate) => candidate.id === order.id);
      if (existing) {
        await sendJson(response, 200, { ok: true, duplicate: true, orderId: existing.id, orderNo: existing.orderNo });
        return;
      }
      data.orders.unshift(order);
      enqueuePrintJob(data, order, "KITCHEN_TICKET");
      await saveData(data);
      await sendJson(response, 201, { ok: true, orderId: order.id, orderNo: order.orderNo, source: platform });
    } catch {
      await sendJson(response, 400, { error: "Invalid external order payload" });
    }
    return;
  }

  if (request.url?.startsWith("/api/data")) {
    if (request.method === "GET") {
      try {
        const body = await readFile(branchDataFile(url.searchParams.get("branch")), "utf8");
        response.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        });
        response.end(body);
      } catch {
        await sendJson(response, 404, { error: "No shared data yet" });
      }
      return;
    }

    if (request.method === "PUT") {
      try {
        const body = await readBody(request);
        await saveDataForRequest(request, JSON.parse(body));
        await sendJson(response, 200, { ok: true });
      } catch {
        await sendJson(response, 400, { error: "Invalid JSON" });
      }
      return;
    }

    await sendJson(response, 405, { error: "Method not allowed" });
    return;
  }

  await serveStatic(request, response);
});

server.listen(port, host, () => {
  console.log(`VietOrder LAN server running at http://${host}:${port}`);
});
