import { hashPassword } from "./auth";
import { buildDailyReportCsv, buildProductSalesCsv } from "./csv";
import { createId } from "./id";
import { itemSubtotal } from "./money";
import { HEADQUARTERS_STORE_ID } from "./permissions";
import { productSalesStatistics, rangeReport } from "./report";
import { createSeedData } from "./seed";
import type { AppData, Branch, Category, Order, OrderStatus, Product, ProductNoteGroup, ProductNoteOption, User } from "./types";
import { DataClientError, type CheckoutOrderInput, type CreateOrderInput, type DataClient, type DataClientContext } from "./dataClient";

const STORAGE_KEY = "vietorder-data-v1";
const STORAGE_KEY_PREFIX = "vietorder-data-v1";
const BRANCH_REGISTRY_KEY = "vietorder-branch-registry-v1";
const SELECTED_BRANCH_KEY = "vietorder-selected-branch-id";
const SESSION_KEY = "vietorder-session-user-id";
const SYNC_ENDPOINT = "/api/data";

function storageKeyForBranch(branchId: string) {
  return branchId === createSeedData().store.id ? STORAGE_KEY : `${STORAGE_KEY_PREFIX}-${branchId}`;
}

function sessionKeyForBranch(branchId: string) {
  return `${SESSION_KEY}-${branchId}`;
}

function defaultBranchRegistry() {
  return createSeedData().branches;
}

function requireData(context?: DataClientContext) {
  if (!context?.data) throw new DataClientError("VALIDATION_ERROR", "Local data client operation requires AppData context.");
  return context.data;
}

function byId<T extends { id: string }>(items: T[], id: string, entity: string) {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new DataClientError("NOT_FOUND", `${entity} not found.`, { details: { id } });
  return item;
}

function nextOrderNo(orders: Order[]) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date()).replaceAll("-", "");
  const count = orders.filter((order) => order.orderNo.startsWith(today)).length + 1;
  return `${today}-${String(count).padStart(3, "0")}`;
}

const defaultAccountRoles: Array<{ role: User["role"]; slug: string; label: string }> = [
  { role: "OWNER", slug: "owner", label: "店主" },
  { role: "MANAGER", slug: "manager", label: "店長" },
  { role: "STAFF", slug: "staff", label: "員工" },
  { role: "KITCHEN", slug: "kitchen", label: "廚房" },
];

function branchAccountScope(branch: Branch) {
  const isHeadquarters = branch.id === HEADQUARTERS_STORE_ID || branch.code === "MAIN";
  const code = isHeadquarters ? "hq" : branch.code.toLowerCase().replace(/[^a-z0-9]+/g, "") || branch.id.toLowerCase();
  const label = isHeadquarters ? "總部" : branch.name.replace(/^VietOrder\s*/, "");
  return { code, label };
}

function scopedDefaultUsers(branch: Branch, sourceUsers = createSeedData().users) {
  const scope = branchAccountScope(branch);
  return defaultAccountRoles.map(({ role, slug, label }) => {
    const source = sourceUsers.find((user) => user.role === role)!;
    return {
      ...source,
      id: `user-${scope.code}-${slug}`,
      storeId: branch.id,
      name: `${scope.label} ${label}`,
      email: `${scope.code}-${slug}@vietorder.local`,
    };
  });
}

function normalizeBranchData(branchId: string, branches = defaultBranchRegistry()) {
  const seed = createSeedData();
  const branch = branches.find((candidate) => candidate.id === branchId) || seed.branches[0];
  return {
    ...seed,
    branches,
    store: {
      ...seed.store,
      id: branch.id,
      name: branch.name,
    },
    users: scopedDefaultUsers(branch, seed.users),
    categories: seed.categories.map((category) => ({ ...category, storeId: branch.id })),
    products: seed.products.map((product) => ({ ...product, storeId: branch.id })),
    productNoteOptions: seed.productNoteOptions.map((note) => ({ ...note, storeId: branch.id })),
    productNoteGroups: seed.productNoteGroups.map((group) => ({ ...group, storeId: branch.id })),
  };
}

async function safeFetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(url, init);
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new DataClientError(response.status === 401 ? "UNAUTHORIZED" : "API_UNAVAILABLE", `LAN data API failed with ${response.status}.`, { status: response.status });
    }
    return await response.json() as T;
  } catch (error) {
    if (error instanceof DataClientError) throw error;
    throw new DataClientError("API_UNAVAILABLE", "LAN data API is unavailable.", { cause: error });
  }
}

class LocalDataClient implements DataClient {
  mode = "local" as const;

  getSelectedBranchId() {
    return localStorage.getItem(SELECTED_BRANCH_KEY);
  }

  setSelectedBranchId(branchId: string) {
    localStorage.setItem(SELECTED_BRANCH_KEY, branchId);
  }

  listBranches() {
    const raw = localStorage.getItem(BRANCH_REGISTRY_KEY);
    if (!raw) return defaultBranchRegistry();
    try {
      const parsed = JSON.parse(raw) as Branch[];
      const map = new Map(defaultBranchRegistry().map((branch) => [branch.id, branch]));
      parsed.forEach((branch) => map.set(branch.id, branch));
      return [...map.values()];
    } catch {
      return defaultBranchRegistry();
    }
  }

  saveBranches(branches: Branch[]) {
    localStorage.setItem(BRANCH_REGISTRY_KEY, JSON.stringify(branches));
  }

  loadData(branchId: string, branches = this.listBranches()) {
    const raw = localStorage.getItem(storageKeyForBranch(branchId));
    if (!raw) return normalizeBranchData(branchId, branches);
    try {
      return JSON.parse(raw) as AppData;
    } catch {
      return normalizeBranchData(branchId, branches);
    }
  }

  saveData(branchId: string, data: AppData) {
    localStorage.setItem(storageKeyForBranch(branchId), JSON.stringify(data));
  }

  async pullData(branchId: string) {
    return safeFetchJson<AppData>(`${SYNC_ENDPOINT}?branch=${encodeURIComponent(branchId)}`, { cache: "no-store" });
  }

  async pushData(branchId: string, data: AppData) {
    await safeFetchJson<{ ok: true }>(`${SYNC_ENDPOINT}?branch=${encodeURIComponent(branchId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  }

  ensureBranchData(branchId: string, data: AppData) {
    if (!localStorage.getItem(storageKeyForBranch(branchId))) this.saveData(branchId, data);
  }

  async login(input: { email: string; password: string; data?: AppData; branchId?: string }) {
    const data = input.data || this.loadData(input.branchId || this.getSelectedBranchId() || createSeedData().store.id);
    const passwordHash = await hashPassword(input.password);
    const user = data.users.find((candidate) => candidate.email.toLowerCase() === input.email.toLowerCase() && candidate.passwordHash === passwordHash && candidate.isActive) || null;
    if (user) {
      const branchId = input.branchId || data.store.id;
      localStorage.setItem(sessionKeyForBranch(branchId), user.id);
      localStorage.setItem(SESSION_KEY, user.id);
    }
    return user;
  }

  getSession(branchId?: string) {
    return (branchId ? localStorage.getItem(sessionKeyForBranch(branchId)) : null) || localStorage.getItem(SESSION_KEY);
  }

  logout(branchId?: string) {
    if (branchId) localStorage.removeItem(sessionKeyForBranch(branchId));
    localStorage.removeItem(SESSION_KEY);
  }

  async listProducts(context?: DataClientContext) {
    return requireData(context).products;
  }

  async createProduct(input: Partial<Product> & Pick<Product, "categoryId" | "nameZh" | "price">, context?: DataClientContext) {
    const data = requireData(context);
    const product: Product = {
      id: input.id || createId("prod"),
      storeId: data.store.id,
      categoryId: input.categoryId,
      nameZh: input.nameZh,
      nameVi: input.nameVi,
      nameEn: input.nameEn,
      nameJa: input.nameJa,
      nameKo: input.nameKo,
      nameTh: input.nameTh,
      nameMs: input.nameMs,
      mnemonicCode: input.mnemonicCode,
      description: input.description,
      price: input.price,
      imageUrl: input.imageUrl,
      sortOrder: input.sortOrder ?? data.products.length + 1,
      isActive: input.isActive ?? true,
    };
    data.products.push(product);
    return product;
  }

  async updateProduct(productId: string, input: Partial<Product>, context?: DataClientContext) {
    const product = byId(requireData(context).products, productId, "Product");
    Object.assign(product, input, { id: product.id, storeId: product.storeId });
    return product;
  }

  async deleteProduct(productId: string, context?: DataClientContext) {
    const data = requireData(context);
    data.products = data.products.filter((product) => product.id !== productId);
    data.productNoteGroups = data.productNoteGroups.map((group) => ({ ...group, productIds: group.productIds.filter((id) => id !== productId) }));
  }

  async listCategories(context?: DataClientContext) {
    return requireData(context).categories;
  }

  async createCategory(input: Partial<Category> & Pick<Category, "nameZh">, context?: DataClientContext) {
    const data = requireData(context);
    const category: Category = {
      id: input.id || createId("cat"),
      storeId: data.store.id,
      nameZh: input.nameZh,
      nameVi: input.nameVi,
      nameEn: input.nameEn,
      nameJa: input.nameJa,
      nameKo: input.nameKo,
      nameTh: input.nameTh,
      nameMs: input.nameMs,
      sortOrder: input.sortOrder ?? data.categories.length + 1,
      isActive: input.isActive ?? true,
    };
    data.categories.push(category);
    return category;
  }

  async updateCategory(categoryId: string, input: Partial<Category>, context?: DataClientContext) {
    const category = byId(requireData(context).categories, categoryId, "Category");
    Object.assign(category, input, { id: category.id, storeId: category.storeId });
    return category;
  }

  async deleteCategory(categoryId: string, context?: DataClientContext) {
    const data = requireData(context);
    if (data.products.some((product) => product.categoryId === categoryId)) throw new DataClientError("VALIDATION_ERROR", "Category has products.");
    data.categories = data.categories.filter((category) => category.id !== categoryId);
  }

  async listProductNoteOptions(context?: DataClientContext) {
    return requireData(context).productNoteOptions;
  }

  async listProductNoteGroups(context?: DataClientContext) {
    return requireData(context).productNoteGroups;
  }

  async createOrder(input: CreateOrderInput, context?: DataClientContext) {
    const data = requireData(context);
    const items = input.items.map((item) => {
      const product = byId(data.products, item.productId, "Product");
      const selectedNotes = (item.noteOptionIds || [])
        .map((noteId) => data.productNoteOptions.find((note) => note.id === noteId && note.isActive))
        .filter(Boolean) as ProductNoteOption[];
      const noteAdjustmentAmount = selectedNotes.reduce((sum, note) => sum + (note.priceDelta || 0), 0);
      const quantity = Math.max(1, Math.trunc(item.quantity));
      const unitPrice = Math.max(0, product.price + noteAdjustmentAmount);
      return {
        id: createId("item"),
        productId: product.id,
        productNameZhSnapshot: product.nameZh,
        productNameViSnapshot: product.nameVi,
        productNameEnSnapshot: product.nameEn,
        baseUnitPrice: product.price,
        unitPrice,
        noteOptionIds: selectedNotes.map((note) => note.id),
        noteAdjustmentAmount,
        quantity,
        subtotal: itemSubtotal(unitPrice, quantity),
        note: item.note?.trim() || undefined,
      };
    });
    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
    const now = new Date().toISOString();
    const order: Order = {
      id: createId("order"),
      storeId: data.store.id,
      orderNo: nextOrderNo(data.orders),
      orderType: input.orderType,
      source: input.source,
      status: "PENDING",
      tableNo: input.tableNo?.trim() || undefined,
      customerName: input.customerName?.trim() || undefined,
      note: input.note?.trim() || undefined,
      totalAmount,
      discountAmount: 0,
      finalAmount: totalAmount,
      createdByUserId: context?.currentUser?.id,
      items,
      createdAt: now,
      updatedAt: now,
    };
    data.orders.unshift(order);
    return order;
  }

  async updateOrderStatus(orderId: string, status: OrderStatus, context?: DataClientContext) {
    const order = byId(requireData(context).orders, orderId, "Order");
    order.status = status;
    order.updatedAt = new Date().toISOString();
    return order;
  }

  async checkoutOrder(orderId: string, input: CheckoutOrderInput, context?: DataClientContext) {
    const data = requireData(context);
    const order = byId(data.orders, orderId, "Order");
    if (order.paidAt) return order;
    const now = new Date().toISOString();
    const finalAmount = Math.max(0, order.totalAmount - Math.max(0, Math.trunc(input.discountAmount || 0)));
    order.discountAmount = order.totalAmount - finalAmount;
    order.finalAmount = finalAmount;
    order.paidAt = now;
    order.paidByUserId = context?.currentUser?.id;
    order.updatedAt = now;
    data.payments.unshift({
      id: createId("payment"),
      orderId,
      method: input.paymentMethod,
      amount: finalAmount,
      receivedAmount: input.receivedAmount,
      referenceNo: input.referenceNo,
      note: input.note,
      createdByUserId: context?.currentUser?.id,
      createdAt: now,
    });
    return order;
  }

  async cancelOrder(orderId: string, reason?: string, context?: DataClientContext) {
    const order = byId(requireData(context).orders, orderId, "Order");
    order.status = "CANCELLED";
    order.note = [order.note, reason].filter(Boolean).join(" / ") || undefined;
    order.cancelledAt = new Date().toISOString();
    order.updatedAt = order.cancelledAt;
    return order;
  }

  async voidOrder(orderId: string, reason?: string, context?: DataClientContext) {
    const order = byId(requireData(context).orders, orderId, "Order");
    order.status = "VOIDED";
    order.note = [order.note, reason].filter(Boolean).join(" / ") || undefined;
    order.voidedAt = new Date().toISOString();
    order.updatedAt = order.voidedAt;
    return order;
  }

  async listOrders(context?: DataClientContext) {
    return requireData(context).orders;
  }

  async getOrder(orderId: string, context?: DataClientContext) {
    return requireData(context).orders.find((order) => order.id === orderId) || null;
  }

  async getKitchenOrders(context?: DataClientContext) {
    return requireData(context).orders.filter((order) => ["PENDING", "PREPARING", "READY"].includes(order.status));
  }

  async getDailyDashboard(input: { start: string; end?: string }, context?: DataClientContext) {
    return rangeReport(requireData(context), input.start, input.end || input.start);
  }

  async getDailyReport(input: { start: string; end?: string }, context?: DataClientContext) {
    return rangeReport(requireData(context), input.start, input.end || input.start);
  }

  async getProductSalesReport(input: { start: string; end?: string }, context?: DataClientContext) {
    return productSalesStatistics(requireData(context), input.start, input.end || input.start);
  }

  async exportDailyReportCsv(input: { start: string; end?: string }, context?: DataClientContext) {
    return buildDailyReportCsv(requireData(context), input.start, input.end || input.start);
  }

  async exportProductsCsv(input: { start: string; end?: string }, context?: DataClientContext) {
    return buildProductSalesCsv(requireData(context), input.start, input.end || input.start);
  }
}

export const localDataClient = new LocalDataClient();
export { storageKeyForBranch, sessionKeyForBranch };
