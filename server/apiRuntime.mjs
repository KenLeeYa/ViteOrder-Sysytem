import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const SESSION_COOKIE = "vietorder_session";
const SESSION_TTL_SECONDS = Number(process.env.VIETORDER_SESSION_TTL_SECONDS || 8 * 60 * 60);
const SESSION_SECRET = process.env.SESSION_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-only-session-secret-change-me");
const WRITE_ROLES = new Set(["OWNER", "MANAGER"]);
const POS_ROLES = new Set(["OWNER", "MANAGER", "STAFF"]);
const KITCHEN_ROLES = new Set(["OWNER", "MANAGER", "KITCHEN"]);
const OWNER_ROLES = new Set(["OWNER"]);
const MANAGER_ROLES = new Set(["OWNER", "MANAGER"]);
const sseClients = new Set();

let prisma;

function db() {
  if (!process.env.DATABASE_URL) return null;
  prisma ||= new PrismaClient();
  return prisma;
}

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

function fromBase64url(input) {
  return Buffer.from(input, "base64url").toString("utf8");
}

function sign(value) {
  if (!SESSION_SECRET) throw Object.assign(new Error("Missing session secret"), { statusCode: 500 });
  return createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");
}

function timingSafeStringEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function createSessionToken(payload) {
  const body = base64url(JSON.stringify({
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  }));
  return `${body}.${sign(body)}`;
}

function parseCookies(request) {
  return Object.fromEntries(String(request.headers.cookie || "").split(";").map((part) => {
    const [name, ...rest] = part.trim().split("=");
    return [name, rest.join("=")];
  }).filter(([name]) => name));
}

function cookieOptions(maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

function setSessionCookie(response, token) {
  response.setHeader("Set-Cookie", `${SESSION_COOKIE}=${token}; ${cookieOptions(SESSION_TTL_SECONDS)}`);
}

function clearSessionCookie(response) {
  response.setHeader("Set-Cookie", `${SESSION_COOKIE}=; ${cookieOptions(0)}`);
}

function parseSessionToken(request) {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature || !timingSafeStringEqual(sign(body), signature)) return null;
  const payload = JSON.parse(fromBase64url(body));
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

function pathParts(pathname) {
  return pathname.split("/").filter(Boolean);
}

function resourceId(pathname, index = 2) {
  return decodeURIComponent(pathParts(pathname)[index] || "");
}

function nowIso() {
  return new Date().toISOString();
}

function businessDate(date = new Date(), timezone = "Asia/Taipei") {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(date);
}

function decimalNumber(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (typeof value.toNumber === "function") return value.toNumber();
  return Number(value);
}

function toMoney(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function serialize(value) {
  if (Array.isArray(value)) return value.map(serialize);
  if (!value || typeof value !== "object") return value;
  if (typeof value.toNumber === "function") return value.toNumber();
  if (value instanceof Date) return value.toISOString();
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, serialize(item)]));
}

function csvEscape(value) {
  const raw = value === null || value === undefined ? "" : String(value);
  const neutralized = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replaceAll('"', '""')}"`;
}

function hashRequest(body) {
  return createHash("sha256").update(JSON.stringify(body)).digest("hex");
}

function hasSessionCookie(request) {
  return Boolean(parseCookies(request)[SESSION_COOKIE]);
}

async function audit(prismaClient, request, context, action, entityType, entityId, beforeJson, afterJson) {
  try {
    await prismaClient.auditLog.create({
      data: {
        organizationId: context.organizationId,
        branchId: context.branchId || null,
        userId: context.userId || null,
        action,
        entityType,
        entityId: String(entityId || "unknown"),
        beforeJson: beforeJson ?? undefined,
        afterJson: afterJson ?? undefined,
        ipAddress: String(request.headers["x-forwarded-for"] || request.socket?.remoteAddress || ""),
        userAgent: String(request.headers["user-agent"] || ""),
        requestId: request.requestId || randomUUID(),
      },
    });
  } catch {
    // Audit should not break the main LAN flow, but production logging must capture this later.
  }
}

async function emitOrderEvent(prismaClient, context, orderId, eventType, payload = {}) {
  const event = await prismaClient.orderEvent.create({
    data: {
      organizationId: context.organizationId,
      branchId: context.branchId,
      orderId,
      eventType,
      payloadJson: payload,
      createdByUserId: context.userId || null,
    },
  });
  broadcastEvent(context, eventType, { orderId, event: serialize(event), ...payload });
  return event;
}

function broadcastEvent(context, eventType, payload) {
  for (const client of sseClients) {
    if (client.organizationId !== context.organizationId) continue;
    if (client.branchId && client.branchId !== context.branchId && client.role !== "OWNER") continue;
    client.response.write(`event: ${eventType}\n`);
    client.response.write(`data: ${JSON.stringify({ ...payload, at: nowIso() })}\n\n`);
  }
}

async function requireDatabase(sendApiError, request, response) {
  const prismaClient = db();
  if (!prismaClient) {
    await sendApiError(request, response, 503, "DATABASE_NOT_CONFIGURED", "DATABASE_URL is required for API mode.");
    return null;
  }
  return prismaClient;
}

function roleAllowed(context, allowedRoles) {
  return allowedRoles.has(context.role);
}

function isHeadquartersOwner(context) {
  return context.role === "OWNER" && context.user?.userBranchRoles?.some((role) => (
    role.branchId === context.branchId && role.role === "OWNER" && role.branch?.code === "HQ"
  ));
}

async function requireAuth(prismaClient, request, response, sendApiError, allowedRoles = null) {
  const payload = parseSessionToken(request);
  if (!payload) {
    await sendApiError(request, response, 401, "UNAUTHENTICATED", "Login is required.");
    return null;
  }

  const user = await prismaClient.user.findFirst({
    where: { id: payload.userId, organizationId: payload.organizationId, isActive: true },
    include: { userBranchRoles: { where: { isActive: true }, include: { branch: true } } },
  });

  if (!user) {
    await sendApiError(request, response, 401, "UNAUTHENTICATED", "Session user is no longer active.");
    return null;
  }

  const activeRole = user.userBranchRoles.find((item) => item.branchId === payload.branchId && item.role === payload.role);
  if (!activeRole) {
    await sendApiError(request, response, 403, "FORBIDDEN", "Branch role is not active.");
    return null;
  }

  const context = {
    userId: user.id,
    organizationId: user.organizationId,
    branchId: payload.branchId,
    role: payload.role,
    user,
  };

  if (allowedRoles && !roleAllowed(context, allowedRoles)) {
    await sendApiError(request, response, 403, "FORBIDDEN", "This role cannot use this API.");
    return null;
  }

  return context;
}

function userDto(user, context) {
  return {
    id: user.id,
    organizationId: user.organizationId,
    name: user.name,
    email: user.email,
    isActive: user.isActive,
    role: context?.role,
    branchId: context?.branchId,
    roles: user.userBranchRoles?.map((role) => ({
      id: role.id,
      branchId: role.branchId,
      branchName: role.branch?.name,
      role: role.role,
      isActive: role.isActive,
    })) || undefined,
  };
}

async function chooseLoginRole(user, branchCode) {
  const roles = user.userBranchRoles.filter((role) => role.isActive && role.branch?.isActive);
  if (!roles.length) return null;
  if (branchCode) {
    return roles.find((role) => role.branch.code.toLowerCase() === String(branchCode).toLowerCase()) || null;
  }
  return roles.find((role) => role.role === "OWNER") || roles[0];
}

function nextOrderNo(count) {
  return `${businessDate().replaceAll("-", "")}-${String(count + 1).padStart(4, "0")}`;
}

async function calculateOrderItems(prismaClient, context, rawItems) {
  const items = [];
  let total = 0;
  for (const rawItem of rawItems) {
    const product = await prismaClient.product.findFirst({
      where: {
        id: rawItem.productId,
        organizationId: context.organizationId,
        OR: [{ branchId: context.branchId }, { branchId: null }],
        isActive: true,
      },
    });
    if (!product) throw Object.assign(new Error("Product not found"), { statusCode: 422, code: "PRODUCT_NOT_AVAILABLE" });
    const quantity = Math.max(1, Math.trunc(Number(rawItem.quantity || 1)));
    const unitPrice = decimalNumber(product.price);
    const modifiers = [];
    let modifierTotal = 0;
    for (const rawModifier of rawItem.modifiers || []) {
      const modifier = await prismaClient.modifierItem.findFirst({
        where: {
          id: rawModifier.modifierItemId,
          organizationId: context.organizationId,
          OR: [{ branchId: context.branchId }, { branchId: null }],
          isActive: true,
        },
        include: { modifierGroup: true },
      });
      if (!modifier) throw Object.assign(new Error("Modifier not found"), { statusCode: 422, code: "MODIFIER_NOT_AVAILABLE" });
      const modifierQuantity = Math.max(1, Math.trunc(Number(rawModifier.quantity || 1)));
      const priceDelta = decimalNumber(modifier.priceDelta);
      const subtotal = toMoney(priceDelta * modifierQuantity * quantity);
      modifierTotal += subtotal;
      modifiers.push({
        modifierGroupNameSnapshot: modifier.modifierGroup.nameZh,
        modifierItemNameSnapshot: modifier.nameZh,
        priceDelta,
        quantity: modifierQuantity,
        subtotal,
      });
    }
    const subtotal = toMoney(unitPrice * quantity + modifierTotal);
    total += subtotal;
    items.push({
      product,
      quantity,
      unitPrice,
      subtotal,
      note: rawItem.note || null,
      modifiers,
    });
  }
  return { items, totalAmount: toMoney(total) };
}

async function createOrder(prismaClient, request, context, input, source = "STAFF") {
  const idempotencyKey = String(request.headers["idempotency-key"] || input.idempotencyKey || "").trim() || null;
  const requestHash = hashRequest(input);
  if (idempotencyKey) {
    const existingKey = await prismaClient.idempotencyKey.findUnique({
      where: { branchId_key: { branchId: context.branchId, key: idempotencyKey } },
    });
    if (existingKey?.status === "COMPLETED") {
      if (existingKey.requestHash !== requestHash) throw Object.assign(new Error("Idempotency conflict"), { statusCode: 409, code: "IDEMPOTENCY_CONFLICT" });
      return existingKey.responseJson;
    }
  }

  const calculated = await calculateOrderItems(prismaClient, context, input.items || []);
  const discountAmount = toMoney(input.discountAmount || 0);
  const finalAmount = toMoney(Math.max(0, calculated.totalAmount - discountAmount));
  const orderCount = await prismaClient.order.count({ where: { branchId: context.branchId } });

  return await prismaClient.$transaction(async (tx) => {
    if (idempotencyKey) {
      await tx.idempotencyKey.upsert({
        where: { branchId_key: { branchId: context.branchId, key: idempotencyKey } },
        update: { status: "PENDING", requestHash },
        create: {
          organizationId: context.organizationId,
          branchId: context.branchId,
          userId: context.userId || null,
          key: idempotencyKey,
          requestHash,
          status: "PENDING",
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
    }

    const order = await tx.order.create({
      data: {
        organizationId: context.organizationId,
        branchId: context.branchId,
        orderNo: input.orderNo || nextOrderNo(orderCount),
        clientGeneratedId: input.clientGeneratedId || null,
        idempotencyKey,
        orderType: input.orderType,
        source,
        status: input.status || "PENDING",
        tableNo: input.tableNo || null,
        customerName: input.customerName || null,
        customerPhone: input.customerPhone || null,
        note: input.note || null,
        totalAmount: calculated.totalAmount,
        discountAmount,
        finalAmount,
        createdByUserId: context.userId || null,
        orderItems: {
          create: calculated.items.map((item) => ({
            organizationId: context.organizationId,
            branchId: context.branchId,
            productId: item.product.id,
            productNameZhSnapshot: item.product.nameZh,
            productNameEnSnapshot: item.product.nameEn,
            productNameViSnapshot: item.product.nameVi,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            subtotal: item.subtotal,
            note: item.note,
            orderItemModifiers: {
              create: item.modifiers.map((modifier) => ({
                organizationId: context.organizationId,
                branchId: context.branchId,
                ...modifier,
              })),
            },
          })),
        },
      },
      include: { orderItems: { include: { orderItemModifiers: true } }, payments: true },
    });

    await tx.printJob.create({
      data: {
        organizationId: context.organizationId,
        branchId: context.branchId,
        orderId: order.id,
        type: "KITCHEN_TICKET",
        status: "PENDING",
        payload: {
          orderNo: order.orderNo,
          orderType: order.orderType,
          source: order.source,
          note: order.note,
          items: order.orderItems.map((item) => ({
            name: item.productNameZhSnapshot,
            quantity: item.quantity,
            note: item.note,
          })),
        },
      },
    });

    await tx.orderEvent.create({
      data: {
        organizationId: context.organizationId,
        branchId: context.branchId,
        orderId: order.id,
        eventType: "ORDER_CREATED",
        payloadJson: { orderId: order.id, orderNo: order.orderNo },
        createdByUserId: context.userId || null,
      },
    });

    const response = { order: serialize(order) };
    if (idempotencyKey) {
      await tx.idempotencyKey.update({
        where: { branchId_key: { branchId: context.branchId, key: idempotencyKey } },
        data: { status: "COMPLETED", responseJson: response },
      });
    }
    return response;
  });
}

function orderInclude() {
  return {
    orderItems: { include: { orderItemModifiers: true } },
    payments: true,
    printJobs: true,
  };
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  branchCode: z.string().optional(),
});

const categorySchema = z.object({
  branchId: z.string().nullable().optional(),
  nameZh: z.string().min(1),
  nameEn: z.string().optional(),
  nameVi: z.string().optional(),
  nameJa: z.string().optional(),
  nameKo: z.string().optional(),
  nameTh: z.string().optional(),
  nameMs: z.string().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

const productSchema = z.object({
  branchId: z.string().nullable().optional(),
  categoryId: z.string().min(1),
  nameZh: z.string().min(1),
  nameEn: z.string().optional(),
  nameVi: z.string().optional(),
  nameJa: z.string().optional(),
  nameKo: z.string().optional(),
  nameTh: z.string().optional(),
  nameMs: z.string().optional(),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative(),
  imageUrl: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

const modifierGroupSchema = z.object({
  branchId: z.string().nullable().optional(),
  nameZh: z.string().min(1),
  nameEn: z.string().optional(),
  nameVi: z.string().optional(),
  nameJa: z.string().optional(),
  nameKo: z.string().optional(),
  nameTh: z.string().optional(),
  nameMs: z.string().optional(),
  selectionMode: z.enum(["SINGLE", "MULTIPLE"]).optional(),
  isRequired: z.boolean().optional(),
  minSelect: z.number().int().nonnegative().optional(),
  maxSelect: z.number().int().nonnegative().nullable().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  productIds: z.array(z.string()).optional(),
});

const modifierItemSchema = z.object({
  branchId: z.string().nullable().optional(),
  modifierGroupId: z.string().min(1),
  nameZh: z.string().min(1),
  nameEn: z.string().optional(),
  nameVi: z.string().optional(),
  nameJa: z.string().optional(),
  nameKo: z.string().optional(),
  nameTh: z.string().optional(),
  nameMs: z.string().optional(),
  priceDelta: z.number().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

const orderSchema = z.object({
  branchId: z.string().optional(),
  idempotencyKey: z.string().optional(),
  clientGeneratedId: z.string().optional(),
  orderType: z.enum(["DINE_IN", "TAKEOUT", "DELIVERY"]),
  status: z.enum(["PENDING", "ACCEPTED"]).optional(),
  tableNo: z.string().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  note: z.string().optional(),
  discountAmount: z.number().nonnegative().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive().optional(),
    note: z.string().optional(),
    modifiers: z.array(z.object({
      modifierItemId: z.string().min(1),
      quantity: z.number().int().positive().optional(),
    })).optional(),
  })).min(1),
});

function parseBody(schema, body) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw Object.assign(new Error("Validation failed"), { statusCode: 400, code: "VALIDATION_ERROR", details: parsed.error.flatten() });
  }
  return parsed.data;
}

export function createApiRuntime({ sendApiError, sendApiResponse, readJsonApiBody, sendJson, logSecurityEvent }) {
  async function handleAuth(request, response, url) {
    const prismaClient = await requireDatabase(sendApiError, request, response);
    if (!prismaClient) return true;

    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      const input = parseBody(loginSchema, await readJsonApiBody(request));
      const user = await prismaClient.user.findFirst({
        where: { email: input.email, isActive: true },
        include: { userBranchRoles: { where: { isActive: true }, include: { branch: true } } },
      });
      if (!user || !bcrypt.compareSync(input.password, user.passwordHash)) {
        if (user) await audit(prismaClient, request, { organizationId: user.organizationId, branchId: null, userId: user.id }, "LOGIN_FAILED", "user", user.id);
        await sendApiError(request, response, 401, "INVALID_CREDENTIALS", "Invalid email or password.");
        return true;
      }
      const selectedRole = await chooseLoginRole(user, input.branchCode);
      if (!selectedRole) {
        await sendApiError(request, response, 403, "NO_ACTIVE_BRANCH_ROLE", "No active branch role is assigned.");
        return true;
      }
      const context = { userId: user.id, organizationId: user.organizationId, branchId: selectedRole.branchId, role: selectedRole.role };
      setSessionCookie(response, createSessionToken(context));
      await audit(prismaClient, request, context, "LOGIN_SUCCEEDED", "user", user.id);
      await sendApiResponse(request, response, 200, { user: userDto(user, context) });
      return true;
    }

    if (url.pathname === "/api/auth/logout" && request.method === "POST") {
      clearSessionCookie(response);
      await sendApiResponse(request, response, 200, { ok: true });
      return true;
    }

    if (url.pathname === "/api/auth/session" && request.method === "GET") {
      const context = await requireAuth(prismaClient, request, response, sendApiError);
      if (!context) return true;
      await sendApiResponse(request, response, 200, { user: userDto(context.user, context) });
      return true;
    }

    return false;
  }

  async function handleBranches(request, response, url) {
    const prismaClient = await requireDatabase(sendApiError, request, response);
    if (!prismaClient) return true;
    const context = await requireAuth(prismaClient, request, response, sendApiError);
    if (!context) return true;

    if (url.pathname === "/api/branches" && request.method === "GET") {
      const where = isHeadquartersOwner(context)
        ? { organizationId: context.organizationId }
        : { id: { in: context.user.userBranchRoles.filter((role) => role.isActive).map((role) => role.branchId) } };
      await sendApiResponse(request, response, 200, { branches: serialize(await prismaClient.branch.findMany({ where, orderBy: { code: "asc" } })) });
      return true;
    }

    if (url.pathname === "/api/branches" && request.method === "POST") {
      if (!isHeadquartersOwner(context)) return sendApiError(request, response, 403, "FORBIDDEN", "Only headquarters owners can create branches.");
      const input = z.object({ code: z.string().min(1), name: z.string().min(1), timezone: z.string().optional(), currency: z.string().optional(), address: z.string().optional(), phone: z.string().optional() }).parse(await readJsonApiBody(request));
      const branch = await prismaClient.branch.create({ data: { organizationId: context.organizationId, ...input } });
      await audit(prismaClient, request, context, "BRANCH_CREATED", "branch", branch.id, null, serialize(branch));
      return sendApiResponse(request, response, 201, { branch: serialize(branch) });
    }

    const id = resourceId(url.pathname);
    if (url.pathname.startsWith("/api/branches/") && request.method === "PATCH") {
      if (!isHeadquartersOwner(context)) return sendApiError(request, response, 403, "FORBIDDEN", "Only headquarters owners can update branches.");
      const input = z.object({ code: z.string().min(1).optional(), name: z.string().min(1).optional(), timezone: z.string().optional(), currency: z.string().optional(), address: z.string().nullable().optional(), phone: z.string().nullable().optional(), isActive: z.boolean().optional() }).parse(await readJsonApiBody(request));
      const before = await prismaClient.branch.findFirst({ where: { id, organizationId: context.organizationId } });
      if (!before) return sendApiError(request, response, 404, "NOT_FOUND", "Branch not found.");
      const branch = await prismaClient.branch.update({ where: { id }, data: input });
      await audit(prismaClient, request, context, "BRANCH_UPDATED", "branch", id, serialize(before), serialize(branch));
      return sendApiResponse(request, response, 200, { branch: serialize(branch) });
    }

    if (url.pathname.startsWith("/api/branches/") && request.method === "DELETE") {
      if (!isHeadquartersOwner(context)) return sendApiError(request, response, 403, "FORBIDDEN", "Only headquarters owners can delete branches.");
      const branch = await prismaClient.branch.update({ where: { id }, data: { isActive: false } });
      await audit(prismaClient, request, context, "BRANCH_DISABLED", "branch", id, null, serialize(branch));
      return sendApiResponse(request, response, 200, { branch: serialize(branch) });
    }

    return false;
  }

  async function handleUsers(request, response, url) {
    const prismaClient = await requireDatabase(sendApiError, request, response);
    if (!prismaClient) return true;
    const context = await requireAuth(prismaClient, request, response, sendApiError, MANAGER_ROLES);
    if (!context) return true;

    if (url.pathname === "/api/roles" && request.method === "GET") return sendApiResponse(request, response, 200, { roles: ["OWNER", "MANAGER", "STAFF", "KITCHEN"] });

    if (url.pathname === "/api/users" && request.method === "GET") {
      const users = await prismaClient.user.findMany({
        where: {
          organizationId: context.organizationId,
          ...(isHeadquartersOwner(context) ? {} : { userBranchRoles: { some: { branchId: context.branchId, isActive: true } } }),
        },
        include: { userBranchRoles: { include: { branch: true } } },
        orderBy: { email: "asc" },
      });
      return sendApiResponse(request, response, 200, {
        users: users.map((user) => userDto({
          ...user,
          userBranchRoles: isHeadquartersOwner(context) ? user.userBranchRoles : user.userBranchRoles.filter((role) => role.branchId === context.branchId),
        })),
      });
    }

    if (url.pathname === "/api/users" && request.method === "POST") {
      if (!roleAllowed(context, OWNER_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only owners can create users.");
      const input = z.object({ name: z.string().min(1), email: z.string().email(), password: z.string().min(8), branchRoles: z.array(z.object({ branchId: z.string(), role: z.enum(["OWNER", "MANAGER", "STAFF", "KITCHEN"]) })).min(1) }).parse(await readJsonApiBody(request));
      if (!isHeadquartersOwner(context) && input.branchRoles.some((role) => role.branchId !== context.branchId)) {
        return sendApiError(request, response, 403, "FORBIDDEN", "Branch owners can only assign users to their own branch.");
      }
      const user = await prismaClient.user.create({
        data: {
          organizationId: context.organizationId,
          name: input.name,
          email: input.email,
          passwordHash: bcrypt.hashSync(input.password, 12),
          userBranchRoles: { create: input.branchRoles.map((role) => ({ branchId: role.branchId, role: role.role })) },
        },
        include: { userBranchRoles: { include: { branch: true } } },
      });
      await audit(prismaClient, request, context, "USER_CREATED", "user", user.id, null, userDto(user));
      return sendApiResponse(request, response, 201, { user: userDto(user) });
    }

    const id = resourceId(url.pathname);
    if (url.pathname.startsWith("/api/users/") && url.pathname.endsWith("/disable") && request.method === "POST") {
      if (!roleAllowed(context, OWNER_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only owners can disable users.");
      if (!isHeadquartersOwner(context)) {
        const targetRole = await prismaClient.userBranchRole.findFirst({ where: { userId: id, branchId: context.branchId, isActive: true } });
        if (!targetRole) return sendApiError(request, response, 404, "NOT_FOUND", "User not found in this branch.");
      }
      const user = await prismaClient.user.update({ where: { id }, data: { isActive: false } });
      await audit(prismaClient, request, context, "USER_DISABLED", "user", id, null, { isActive: false });
      return sendApiResponse(request, response, 200, { user: userDto(user) });
    }

    if (url.pathname.startsWith("/api/users/") && url.pathname.endsWith("/branch-roles") && request.method === "PUT") {
      if (!roleAllowed(context, OWNER_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only owners can update roles.");
      const input = z.object({ branchRoles: z.array(z.object({ branchId: z.string(), role: z.enum(["OWNER", "MANAGER", "STAFF", "KITCHEN"]) })) }).parse(await readJsonApiBody(request));
      if (!isHeadquartersOwner(context) && input.branchRoles.some((role) => role.branchId !== context.branchId)) {
        return sendApiError(request, response, 403, "FORBIDDEN", "Branch owners can only assign users to their own branch.");
      }
      await prismaClient.$transaction([
        prismaClient.userBranchRole.deleteMany({ where: { userId: id } }),
        ...input.branchRoles.map((role) => prismaClient.userBranchRole.create({ data: { userId: id, branchId: role.branchId, role: role.role } })),
      ]);
      await audit(prismaClient, request, context, "USER_ROLES_UPDATED", "user", id, null, input);
      return sendApiResponse(request, response, 200, { ok: true });
    }

    if (url.pathname.startsWith("/api/users/") && request.method === "PATCH") {
      if (!roleAllowed(context, OWNER_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only owners can update users.");
      if (!isHeadquartersOwner(context)) {
        const targetRole = await prismaClient.userBranchRole.findFirst({ where: { userId: id, branchId: context.branchId, isActive: true } });
        if (!targetRole) return sendApiError(request, response, 404, "NOT_FOUND", "User not found in this branch.");
      }
      const input = z.object({ name: z.string().min(1).optional(), email: z.string().email().optional(), password: z.string().min(8).optional(), isActive: z.boolean().optional() }).parse(await readJsonApiBody(request));
      const data = { ...input };
      if (input.password) data.passwordHash = bcrypt.hashSync(input.password, 12);
      delete data.password;
      const user = await prismaClient.user.update({ where: { id }, data, include: { userBranchRoles: { include: { branch: true } } } });
      await audit(prismaClient, request, context, "USER_UPDATED", "user", id, null, userDto(user));
      return sendApiResponse(request, response, 200, { user: userDto(user) });
    }

    return false;
  }

  async function handleCatalog(request, response, url) {
    const prismaClient = await requireDatabase(sendApiError, request, response);
    if (!prismaClient) return true;
    const context = await requireAuth(prismaClient, request, response, sendApiError);
    if (!context) return true;
    const branchFilter = { organizationId: context.organizationId, OR: [{ branchId: context.branchId }, { branchId: null }] };

    if (url.pathname === "/api/categories" && request.method === "GET") {
      const categories = await prismaClient.productCategory.findMany({ where: branchFilter, orderBy: [{ sortOrder: "asc" }, { nameZh: "asc" }] });
      return sendApiResponse(request, response, 200, { categories: serialize(categories) });
    }
    if (url.pathname === "/api/categories" && request.method === "POST") {
      if (!roleAllowed(context, WRITE_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only managers can create categories.");
      const input = parseBody(categorySchema, await readJsonApiBody(request));
      const category = await prismaClient.productCategory.create({ data: { ...input, organizationId: context.organizationId, branchId: input.branchId === undefined ? context.branchId : input.branchId } });
      await audit(prismaClient, request, context, "CATEGORY_CREATED", "product_category", category.id, null, serialize(category));
      return sendApiResponse(request, response, 201, { category: serialize(category) });
    }
    if (url.pathname.startsWith("/api/categories/")) {
      const id = resourceId(url.pathname);
      if (!roleAllowed(context, WRITE_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only managers can change categories.");
      if (request.method === "PATCH") {
        const input = parseBody(categorySchema.partial(), await readJsonApiBody(request));
        const before = await prismaClient.productCategory.findFirst({ where: { id, organizationId: context.organizationId } });
        if (!before) return sendApiError(request, response, 404, "NOT_FOUND", "Category not found.");
        const category = await prismaClient.productCategory.update({ where: { id }, data: input });
        await audit(prismaClient, request, context, "CATEGORY_UPDATED", "product_category", id, serialize(before), serialize(category));
        return sendApiResponse(request, response, 200, { category: serialize(category) });
      }
      if (request.method === "DELETE") {
        const category = await prismaClient.productCategory.update({ where: { id }, data: { isActive: false } });
        await audit(prismaClient, request, context, "CATEGORY_DISABLED", "product_category", id);
        return sendApiResponse(request, response, 200, { category: serialize(category) });
      }
    }

    if (url.pathname === "/api/products" && request.method === "GET") {
      const products = await prismaClient.product.findMany({ where: branchFilter, include: { category: true, productModifierGroups: true }, orderBy: [{ sortOrder: "asc" }, { nameZh: "asc" }] });
      return sendApiResponse(request, response, 200, { products: serialize(products) });
    }
    if (url.pathname === "/api/products" && request.method === "POST") {
      if (!roleAllowed(context, WRITE_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only managers can create products.");
      const input = parseBody(productSchema, await readJsonApiBody(request));
      const product = await prismaClient.product.create({ data: { ...input, organizationId: context.organizationId, branchId: input.branchId === undefined ? context.branchId : input.branchId, price: input.price } });
      await audit(prismaClient, request, context, "PRODUCT_CREATED", "product", product.id, null, serialize(product));
      return sendApiResponse(request, response, 201, { product: serialize(product) });
    }
    if (url.pathname.startsWith("/api/products/")) {
      const id = resourceId(url.pathname);
      if (!roleAllowed(context, WRITE_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only managers can change products.");
      if (request.method === "PATCH") {
        const input = parseBody(productSchema.partial(), await readJsonApiBody(request));
        const before = await prismaClient.product.findFirst({ where: { id, organizationId: context.organizationId } });
        if (!before) return sendApiError(request, response, 404, "NOT_FOUND", "Product not found.");
        const product = await prismaClient.product.update({ where: { id }, data: input });
        await audit(prismaClient, request, context, "PRODUCT_UPDATED", "product", id, serialize(before), serialize(product));
        return sendApiResponse(request, response, 200, { product: serialize(product) });
      }
      if (request.method === "DELETE") {
        const product = await prismaClient.product.update({ where: { id }, data: { isActive: false } });
        await audit(prismaClient, request, context, "PRODUCT_DISABLED", "product", id);
        return sendApiResponse(request, response, 200, { product: serialize(product) });
      }
    }

    if (url.pathname === "/api/modifier-groups" && request.method === "GET") {
      const groups = await prismaClient.modifierGroup.findMany({ where: branchFilter, include: { modifierItems: true, productModifierGroups: true }, orderBy: [{ sortOrder: "asc" }, { nameZh: "asc" }] });
      return sendApiResponse(request, response, 200, { modifierGroups: serialize(groups) });
    }
    if (url.pathname === "/api/modifier-groups" && request.method === "POST") {
      if (!roleAllowed(context, WRITE_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only managers can create modifier groups.");
      const input = parseBody(modifierGroupSchema, await readJsonApiBody(request));
      const { productIds = [], ...groupInput } = input;
      const group = await prismaClient.modifierGroup.create({
        data: {
          ...groupInput,
          organizationId: context.organizationId,
          branchId: input.branchId === undefined ? context.branchId : input.branchId,
          productModifierGroups: { create: productIds.map((productId, index) => ({ organizationId: context.organizationId, branchId: context.branchId, productId, sortOrder: index })) },
        },
      });
      await audit(prismaClient, request, context, "MODIFIER_GROUP_CREATED", "modifier_group", group.id);
      return sendApiResponse(request, response, 201, { modifierGroup: serialize(group) });
    }
    if (url.pathname.startsWith("/api/modifier-groups/")) {
      const id = resourceId(url.pathname);
      if (!roleAllowed(context, WRITE_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only managers can change modifier groups.");
      if (request.method === "PATCH") {
        const input = parseBody(modifierGroupSchema.partial(), await readJsonApiBody(request));
        const { productIds, ...groupInput } = input;
        const group = await prismaClient.modifierGroup.update({ where: { id }, data: groupInput });
        if (productIds) {
          await prismaClient.productModifierGroup.deleteMany({ where: { modifierGroupId: id } });
          await prismaClient.productModifierGroup.createMany({ data: productIds.map((productId, index) => ({ organizationId: context.organizationId, branchId: context.branchId, modifierGroupId: id, productId, sortOrder: index })) });
        }
        await audit(prismaClient, request, context, "MODIFIER_GROUP_UPDATED", "modifier_group", id);
        return sendApiResponse(request, response, 200, { modifierGroup: serialize(group) });
      }
      if (request.method === "DELETE") {
        const group = await prismaClient.modifierGroup.update({ where: { id }, data: { isActive: false } });
        await audit(prismaClient, request, context, "MODIFIER_GROUP_DISABLED", "modifier_group", id);
        return sendApiResponse(request, response, 200, { modifierGroup: serialize(group) });
      }
    }

    if (url.pathname === "/api/modifier-items" && request.method === "GET") {
      const items = await prismaClient.modifierItem.findMany({ where: branchFilter, include: { modifierGroup: true }, orderBy: [{ sortOrder: "asc" }, { nameZh: "asc" }] });
      return sendApiResponse(request, response, 200, { modifierItems: serialize(items) });
    }
    if (url.pathname === "/api/modifier-items" && request.method === "POST") {
      if (!roleAllowed(context, WRITE_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only managers can create modifier items.");
      const input = parseBody(modifierItemSchema, await readJsonApiBody(request));
      const item = await prismaClient.modifierItem.create({ data: { ...input, organizationId: context.organizationId, branchId: input.branchId === undefined ? context.branchId : input.branchId } });
      await audit(prismaClient, request, context, "MODIFIER_ITEM_CREATED", "modifier_item", item.id);
      return sendApiResponse(request, response, 201, { modifierItem: serialize(item) });
    }
    if (url.pathname.startsWith("/api/modifier-items/")) {
      const id = resourceId(url.pathname);
      if (!roleAllowed(context, WRITE_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only managers can change modifier items.");
      if (request.method === "PATCH") {
        const input = parseBody(modifierItemSchema.partial(), await readJsonApiBody(request));
        const item = await prismaClient.modifierItem.update({ where: { id }, data: input });
        await audit(prismaClient, request, context, "MODIFIER_ITEM_UPDATED", "modifier_item", id);
        return sendApiResponse(request, response, 200, { modifierItem: serialize(item) });
      }
      if (request.method === "DELETE") {
        const item = await prismaClient.modifierItem.update({ where: { id }, data: { isActive: false } });
        await audit(prismaClient, request, context, "MODIFIER_ITEM_DISABLED", "modifier_item", id);
        return sendApiResponse(request, response, 200, { modifierItem: serialize(item) });
      }
    }

    return false;
  }

  async function handleOrders(request, response, url) {
    const prismaClient = await requireDatabase(sendApiError, request, response);
    if (!prismaClient) return true;
    const isPublic = url.pathname.startsWith("/api/public/");
    let context;

    if (isPublic) {
      if (request.method !== "GET" && request.cachedJsonBody === undefined) request.cachedJsonBody = await readJsonApiBody(request);
      const branchId = url.searchParams.get("branchId") || request.cachedJsonBody?.branchId || null;
      const branch = await prismaClient.branch.findFirst({ where: { id: branchId || "", isActive: true } });
      if (!branch) return sendApiError(request, response, 404, "BRANCH_NOT_FOUND", "Branch not found.");
      context = { organizationId: branch.organizationId, branchId: branch.id, role: "CUSTOMER", userId: null };
    } else {
      context = await requireAuth(prismaClient, request, response, sendApiError, url.pathname.startsWith("/api/kitchen") ? KITCHEN_ROLES : POS_ROLES);
      if (!context) return true;
    }

    if (url.pathname === "/api/public/menu" && request.method === "GET") {
      const categories = await prismaClient.productCategory.findMany({ where: { organizationId: context.organizationId, OR: [{ branchId: context.branchId }, { branchId: null }], isActive: true }, orderBy: { sortOrder: "asc" } });
      const products = await prismaClient.product.findMany({ where: { organizationId: context.organizationId, OR: [{ branchId: context.branchId }, { branchId: null }], isActive: true }, orderBy: { sortOrder: "asc" } });
      const modifierGroups = await prismaClient.modifierGroup.findMany({ where: { organizationId: context.organizationId, OR: [{ branchId: context.branchId }, { branchId: null }], isActive: true }, include: { modifierItems: { where: { isActive: true }, orderBy: { sortOrder: "asc" } }, productModifierGroups: true }, orderBy: { sortOrder: "asc" } });
      return sendApiResponse(request, response, 200, { menu: serialize({ categories, products, modifierGroups }) });
    }

    if ((url.pathname === "/api/orders" || url.pathname === "/api/kitchen/orders") && request.method === "GET") {
      const kitchen = url.pathname === "/api/kitchen/orders";
      const status = url.searchParams.get("status");
      const where = { organizationId: context.organizationId, branchId: context.branchId };
      if (status) where.status = status;
      if (kitchen && !status) where.status = { in: ["PENDING", "ACCEPTED", "PREPARING", "READY"] };
      const orders = await prismaClient.order.findMany({ where, include: orderInclude(), orderBy: { createdAt: "desc" }, take: Math.min(Number(url.searchParams.get("limit") || 100), 200) });
      return sendApiResponse(request, response, 200, { orders: serialize(orders) });
    }

    if ((url.pathname === "/api/orders" || url.pathname === "/api/public/orders" || url.pathname === "/api/sync/orders") && request.method === "POST") {
      const rawBody = request.cachedJsonBody || await readJsonApiBody(request);
      const input = parseBody(url.pathname === "/api/sync/orders" ? z.object({ orders: z.array(orderSchema) }) : orderSchema, rawBody);
      if (url.pathname === "/api/sync/orders") {
        const results = [];
        for (const offlineOrder of input.orders) results.push(await createOrder(prismaClient, request, context, offlineOrder, "STAFF"));
        return sendApiResponse(request, response, 200, { results: serialize(results) });
      }
      const result = await createOrder(prismaClient, request, context, input, isPublic ? "QR_MENU" : "STAFF");
      broadcastEvent(context, "ORDER_CREATED", { orderId: result.order.id });
      return sendApiResponse(request, response, 201, serialize(result));
    }

    if (url.pathname === "/api/sync/status" && request.method === "GET") {
      const logs = await prismaClient.clientSyncLog.findMany({ where: { organizationId: context.organizationId, branchId: context.branchId }, orderBy: { createdAt: "desc" }, take: 50 });
      return sendApiResponse(request, response, 200, { syncLogs: serialize(logs) });
    }

    if (url.pathname === "/api/sync/retry" && request.method === "POST") {
      return sendApiResponse(request, response, 202, { ok: true, message: "Retry is accepted by the API scaffold; client should resubmit failed items with the original idempotency key." });
    }

    const id = resourceId(url.pathname, url.pathname.startsWith("/api/public/orders/") ? 3 : 2);
    if ((url.pathname.startsWith("/api/orders/") || url.pathname.startsWith("/api/public/orders/")) && request.method === "GET") {
      const order = await prismaClient.order.findFirst({ where: { id, organizationId: context.organizationId, branchId: context.branchId }, include: orderInclude() });
      if (!order) return sendApiError(request, response, 404, "NOT_FOUND", "Order not found.");
      return sendApiResponse(request, response, 200, { order: serialize(order) });
    }

    if ((url.pathname.endsWith("/status") || url.pathname.includes("/kitchen/orders/")) && request.method === "PATCH") {
      const orderId = url.pathname.includes("/kitchen/orders/") ? resourceId(url.pathname, 3) : id;
      const input = z.object({ status: z.enum(["PENDING", "ACCEPTED", "PREPARING", "READY", "PAID", "CANCELLED", "VOIDED"]) }).parse(await readJsonApiBody(request));
      const order = await prismaClient.order.update({ where: { id: orderId }, data: { status: input.status }, include: orderInclude() });
      await emitOrderEvent(prismaClient, context, order.id, input.status === "READY" ? "ORDER_READY" : "ORDER_UPDATED", { status: input.status });
      await audit(prismaClient, request, context, "ORDER_STATUS_UPDATED", "order", order.id, null, { status: input.status });
      return sendApiResponse(request, response, 200, { order: serialize(order) });
    }

    if (url.pathname.endsWith("/checkout") && request.method === "POST") {
      const input = z.object({ method: z.enum(["CASH", "LINE_PAY", "JKO_PAY", "FOODPANDA", "UBEREATS", "OTHER"]), amount: z.number().optional(), receivedAmount: z.number().optional(), referenceNo: z.string().optional(), note: z.string().optional() }).parse(await readJsonApiBody(request));
      const order = await prismaClient.order.findFirst({ where: { id, organizationId: context.organizationId, branchId: context.branchId }, include: orderInclude() });
      if (!order) return sendApiError(request, response, 404, "NOT_FOUND", "Order not found.");
      const finalAmount = decimalNumber(order.finalAmount);
      const paidOrder = await prismaClient.$transaction(async (tx) => {
        await tx.payment.create({ data: { organizationId: context.organizationId, branchId: context.branchId, orderId: order.id, method: input.method, amount: input.amount ?? finalAmount, receivedAmount: input.receivedAmount ?? null, changeAmount: input.receivedAmount ? toMoney(input.receivedAmount - finalAmount) : null, referenceNo: input.referenceNo || null, note: input.note || null, createdByUserId: context.userId || null } });
        await tx.printJob.create({ data: { organizationId: context.organizationId, branchId: context.branchId, orderId: order.id, type: "RECEIPT", status: "PENDING", payload: { orderNo: order.orderNo, finalAmount } } });
        return tx.order.update({ where: { id: order.id }, data: { status: "PAID", paidAt: new Date(), paidByUserId: context.userId || null }, include: orderInclude() });
      });
      await emitOrderEvent(prismaClient, context, order.id, "ORDER_PAID", { method: input.method });
      await audit(prismaClient, request, context, "ORDER_CHECKED_OUT", "order", order.id, serialize(order), serialize(paidOrder));
      return sendApiResponse(request, response, 200, { order: serialize(paidOrder) });
    }

    if (url.pathname.endsWith("/cancel") && request.method === "POST") {
      const order = await prismaClient.order.update({ where: { id }, data: { status: "CANCELLED", cancelledAt: new Date() }, include: orderInclude() });
      await emitOrderEvent(prismaClient, context, id, "ORDER_CANCELLED");
      await audit(prismaClient, request, context, "ORDER_CANCELLED", "order", id);
      return sendApiResponse(request, response, 200, { order: serialize(order) });
    }

    if (url.pathname.endsWith("/void") && request.method === "POST") {
      if (!roleAllowed(context, MANAGER_ROLES)) return sendApiError(request, response, 403, "FORBIDDEN", "Only owner or manager can void completed orders.");
      const order = await prismaClient.order.update({ where: { id }, data: { status: "VOIDED", voidedAt: new Date() }, include: orderInclude() });
      await emitOrderEvent(prismaClient, context, id, "ORDER_VOIDED");
      await audit(prismaClient, request, context, "ORDER_VOIDED", "order", id);
      return sendApiResponse(request, response, 200, { order: serialize(order) });
    }

    return false;
  }

  async function handleReports(request, response, url) {
    const prismaClient = await requireDatabase(sendApiError, request, response);
    if (!prismaClient) return true;
    const context = await requireAuth(prismaClient, request, response, sendApiError, MANAGER_ROLES);
    if (!context) return true;
    const date = url.searchParams.get("date") || businessDate();
    const start = new Date(`${date}T00:00:00.000+08:00`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

    if (url.pathname === "/api/reports/daily" || url.pathname === "/api/reports/daily.csv") {
      const orders = await prismaClient.order.findMany({ where: { organizationId: context.organizationId, branchId: context.branchId, status: "PAID", paidAt: { gte: start, lt: end } }, include: { payments: true } });
      const total = toMoney(orders.reduce((sum, order) => sum + decimalNumber(order.finalAmount), 0));
      const byMethod = {};
      for (const order of orders) for (const payment of order.payments) byMethod[payment.method] = toMoney((byMethod[payment.method] || 0) + decimalNumber(payment.amount));
      const report = { date, total, orderCount: orders.length, byMethod };
      if (url.pathname.endsWith(".csv")) {
        response.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store" });
        response.end([["date", "total", "order_count"], [date, total, orders.length]].map((row) => row.map(csvEscape).join(",")).join("\n"));
        return true;
      }
      return sendApiResponse(request, response, 200, { report });
    }

    if (url.pathname === "/api/reports/products" || url.pathname === "/api/reports/products.csv") {
      const items = await prismaClient.orderItem.findMany({ where: { organizationId: context.organizationId, branchId: context.branchId, order: { status: "PAID", paidAt: { gte: start, lt: end } } } });
      const productMap = new Map();
      for (const item of items) {
        const key = item.productId || item.productNameZhSnapshot;
        const current = productMap.get(key) || { productId: item.productId, name: item.productNameZhSnapshot, quantity: 0, subtotal: 0 };
        current.quantity += item.quantity;
        current.subtotal = toMoney(current.subtotal + decimalNumber(item.subtotal));
        productMap.set(key, current);
      }
      const rows = [...productMap.values()];
      if (url.pathname.endsWith(".csv")) {
        response.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store" });
        response.end([["product_id", "name", "quantity", "subtotal"], ...rows.map((row) => [row.productId || "", row.name, row.quantity, row.subtotal])].map((row) => row.map(csvEscape).join(",")).join("\n"));
        return true;
      }
      return sendApiResponse(request, response, 200, { products: rows });
    }

    return false;
  }

  async function handlePrintJobs(request, response, url) {
    if (!hasSessionCookie(request) && url.searchParams.get("mode") !== "api") return false;
    const prismaClient = await requireDatabase(sendApiError, request, response);
    if (!prismaClient) return true;
    const context = await requireAuth(prismaClient, request, response, sendApiError, POS_ROLES);
    if (!context) return true;
    if (url.pathname === "/api/print-jobs" && request.method === "GET") {
      const status = url.searchParams.get("status") || undefined;
      const jobs = await prismaClient.printJob.findMany({ where: { organizationId: context.organizationId, branchId: context.branchId, ...(status ? { status } : {}) }, orderBy: { createdAt: "asc" }, take: 100 });
      return sendApiResponse(request, response, 200, { printJobs: serialize(jobs) });
    }
    if (url.pathname.startsWith("/api/print-jobs/") && request.method === "PATCH") {
      const id = resourceId(url.pathname, 2);
      const input = z.object({ status: z.enum(["PENDING", "PRINTED", "FAILED", "CANCELLED"]), lastError: z.string().nullable().optional() }).parse(await readJsonApiBody(request));
      const job = await prismaClient.printJob.update({ where: { id }, data: { status: input.status, lastError: input.lastError ?? undefined, printedAt: input.status === "PRINTED" ? new Date() : undefined, retryCount: input.status === "FAILED" ? { increment: 1 } : undefined } });
      broadcastEvent(context, "PRINT_JOB_UPDATED", { printJobId: id, status: input.status });
      return sendApiResponse(request, response, 200, { printJob: serialize(job) });
    }
    return false;
  }

  async function handleEvents(request, response, url) {
    const prismaClient = await requireDatabase(sendApiError, request, response);
    if (!prismaClient) return true;
    const context = await requireAuth(prismaClient, request, response, sendApiError);
    if (!context) return true;
    response.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    });
    const client = { response, organizationId: context.organizationId, branchId: context.branchId, role: context.role };
    sseClients.add(client);
    response.write(`event: connected\n`);
    response.write(`data: ${JSON.stringify({ requestId: request.requestId, at: nowIso() })}\n\n`);
    const heartbeat = setInterval(() => {
      response.write(`event: heartbeat\n`);
      response.write(`data: ${JSON.stringify({ at: nowIso() })}\n\n`);
    }, 25_000);
    request.on("close", () => {
      clearInterval(heartbeat);
      sseClients.delete(client);
    });
    return true;
  }

  async function handleHealth(request, response) {
    const prismaClient = db();
    let database = "not_configured";
    if (prismaClient) {
      try {
        await prismaClient.$queryRaw`SELECT 1`;
        database = "ok";
      } catch {
        database = "unavailable";
      }
    }
    return sendApiResponse(request, response, 200, { ok: database !== "unavailable", status: database === "unavailable" ? "degraded" : "ok", database, at: nowIso() });
  }

  return async function handleProductionApi(request, response, url) {
    try {
      if (url.pathname === "/api/health" && request.method === "GET") return await handleHealth(request, response);
      if (url.pathname === "/api/version" && request.method === "GET") return await sendApiResponse(request, response, 200, { name: "VietOrder API", version: "0.1.0-full-api-foundation", phase: "api-foundation", node: process.version });
      if (url.pathname === "/api/events" && request.method === "GET") return await handleEvents(request, response, url);
      if (url.pathname.startsWith("/api/auth/")) return await handleAuth(request, response, url);
      if (url.pathname === "/api/branches" || url.pathname.startsWith("/api/branches/")) return await handleBranches(request, response, url);
      if (url.pathname === "/api/users" || url.pathname.startsWith("/api/users/") || url.pathname === "/api/roles") return await handleUsers(request, response, url);
      if (url.pathname === "/api/categories" || url.pathname.startsWith("/api/categories/") || url.pathname === "/api/products" || url.pathname.startsWith("/api/products/") || url.pathname === "/api/modifier-groups" || url.pathname.startsWith("/api/modifier-groups/") || url.pathname === "/api/modifier-items" || url.pathname.startsWith("/api/modifier-items/")) return await handleCatalog(request, response, url);
      if (url.pathname === "/api/orders" || url.pathname.startsWith("/api/orders/") || url.pathname === "/api/kitchen/orders" || url.pathname.startsWith("/api/kitchen/orders/") || url.pathname.startsWith("/api/public/") || url.pathname.startsWith("/api/sync/")) return await handleOrders(request, response, url);
      if (url.pathname.startsWith("/api/reports/")) return await handleReports(request, response, url);
      if (url.pathname === "/api/print-jobs" || url.pathname.startsWith("/api/print-jobs/")) return await handlePrintJobs(request, response, url);
      return false;
    } catch (error) {
      const status = error?.statusCode || 500;
      const code = error?.code || (status === 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_FAILED");
      if (status >= 500) logSecurityEvent(request, "api_error", { code, message: error?.message });
      await sendApiError(request, response, status, code, status >= 500 ? "Unexpected API error." : error.message, error.details);
      return true;
    }
  };
}
