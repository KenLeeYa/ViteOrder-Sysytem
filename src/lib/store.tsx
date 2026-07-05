import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { hashPassword } from "./auth";
import { asBoolean, splitList, type CsvRow } from "./catalogCsv";
import { createId } from "./id";
import { clampDiscount, itemSubtotal } from "./money";
import { canManageHeadquarters, canManageStoreSettings, HEADQUARTERS_STORE_ID, isHeadquartersData } from "./permissions";
import { isSafeImageUrl, normalizeSafeImageUrl } from "./security";
import { createSeedData } from "./seed";
import type { AppData, Branch, Category, IntegrationSetting, Order, OrderItem, OrderStatus, OrderType, PaymentMethod, PaymentOption, Product, ProductNoteGroup, ProductNoteOption, Role, User } from "./types";

const STORAGE_KEY = "vietorder-data-v1";
const STORAGE_KEY_PREFIX = "vietorder-data-v1";
const BRANCH_REGISTRY_KEY = "vietorder-branch-registry-v1";
const SELECTED_BRANCH_KEY = "vietorder-selected-branch-id";
const SESSION_KEY = "vietorder-session-user-id";
const SYNC_ENDPOINT = "/api/data";
export { HEADQUARTERS_STORE_ID, isHeadquartersData };

const productSchema = z.object({
  categoryId: z.string().min(1),
  nameZh: z.string().min(1),
  nameVi: z.string().optional(),
  nameEn: z.string().optional(),
  nameJa: z.string().optional(),
  nameKo: z.string().optional(),
  nameTh: z.string().optional(),
  nameMs: z.string().optional(),
  mnemonicCode: z.string().optional(),
  description: z.string().optional(),
  price: z.coerce.number().int().min(0),
  imageUrl: z.string().max(1_000_000).refine(isSafeImageUrl, "Invalid or unsafe image URL").optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

const categorySchema = z.object({
  nameZh: z.string().min(1),
  nameVi: z.string().optional(),
  nameEn: z.string().optional(),
  nameJa: z.string().optional(),
  nameKo: z.string().optional(),
  nameTh: z.string().optional(),
  nameMs: z.string().optional(),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

const productNoteOptionSchema = z.object({
  label: z.string().min(1),
  labelVi: z.string().optional(),
  labelEn: z.string().optional(),
  labelJa: z.string().optional(),
  labelKo: z.string().optional(),
  labelTh: z.string().optional(),
  labelMs: z.string().optional(),
  priceDelta: z.coerce.number().int(),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

const productNoteGroupSchema = z.object({
  name: z.string().min(1),
  nameVi: z.string().optional(),
  nameEn: z.string().optional(),
  nameJa: z.string().optional(),
  nameKo: z.string().optional(),
  nameTh: z.string().optional(),
  nameMs: z.string().optional(),
  productIds: z.array(z.string()).min(1),
  noteOptionIds: z.array(z.string()).min(1),
  selectionMode: z.enum(["SINGLE", "MULTIPLE"]),
  isRequired: z.boolean(),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

interface OrderDraftItem {
  productId: string;
  quantity: number;
  note?: string;
  noteOptionIds?: string[];
}

interface CreateOrderInput {
  orderType: OrderType;
  source: "STAFF" | "QR_MENU";
  tableNo?: string;
  customerName?: string;
  note?: string;
  items: OrderDraftItem[];
}

interface StoreContextValue {
  data: AppData;
  branches: Branch[];
  selectedBranchId: string;
  currentUser: User | null;
  selectBranch(branchId: string): void;
  login(email: string, password: string): Promise<boolean>;
  logout(): void;
  resetDemoData(): void;
  requestCustomerPayment(orderId: string, paymentMethod: PaymentMethod): void;
  recordOnlinePayment(orderId: string, paymentMethod: PaymentMethod, referenceNo?: string): void;
  createOrder(input: CreateOrderInput): Order;
  updateOrderStatus(orderId: string, status: OrderStatus): void;
  cancelOrder(orderId: string, reason?: string): void;
  checkoutOrder(orderId: string, input: { discountAmount: number; paymentMethod: PaymentMethod; receivedAmount?: number; referenceNo?: string; note?: string }): void;
  upsertProduct(input: Partial<Product> & Pick<Product, "categoryId" | "nameZh" | "price">): void;
  toggleProduct(productId: string): void;
  deleteProduct(productId: string): void;
  upsertProductNoteOption(input: Partial<ProductNoteOption> & Pick<ProductNoteOption, "label">): void;
  deleteProductNoteOption(noteOptionId: string): void;
  toggleProductNoteOption(noteOptionId: string): void;
  upsertProductNoteGroup(input: Partial<ProductNoteGroup> & Pick<ProductNoteGroup, "name" | "productIds" | "noteOptionIds">): void;
  deleteProductNoteGroup(noteGroupId: string): void;
  toggleProductNoteGroup(noteGroupId: string): void;
  importProductsFromRows(rows: CsvRow[]): void;
  importNotesFromRows(rows: CsvRow[]): void;
  importNoteGroupsFromRows(rows: CsvRow[]): void;
  upsertCategory(input: Partial<Category> & Pick<Category, "nameZh">): void;
  toggleCategory(categoryId: string): void;
  deleteCategory(categoryId: string): boolean;
  updateStoreSettings(input: { cancelPin: string; enabledOrderTypes: OrderType[] }): void;
  upsertPaymentMethod(input: Partial<PaymentOption> & Pick<PaymentOption, "label">): void;
  deletePaymentMethod(paymentMethodId: string): void;
  upsertBranch(input: Partial<Branch> & Pick<Branch, "name" | "code" | "isActive">): void;
  deleteBranch(branchId: string): void;
  updateIntegration(input: IntegrationSetting): void;
  upsertUser(input: Partial<User> & { name: string; email: string; role: Role; password?: string; isActive: boolean }): Promise<void>;
  deleteUser(userId: string): void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const id = createId;

function storageKeyForBranch(branchId: string) {
  return branchId === createSeedData().store.id ? STORAGE_KEY : `${STORAGE_KEY_PREFIX}-${branchId}`;
}

function sessionKeyForBranch(branchId: string) {
  return `${SESSION_KEY}-${branchId}`;
}

function branchFromPath() {
  const match = window.location.pathname.match(/^\/menu\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

function defaultBranchRegistry() {
  return createSeedData().branches;
}

function readBranchRegistry() {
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

function writeBranchRegistry(branches: Branch[]) {
  localStorage.setItem(BRANCH_REGISTRY_KEY, JSON.stringify(branches));
}

const defaultAccountRoles: Array<{ role: Role; slug: string; label: string }> = [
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

function shouldReplaceDefaultUsers(users: User[] = []) {
  if (users.length !== defaultAccountRoles.length) return false;
  return defaultAccountRoles.every(({ role }) => users.some((user) => user.role === role && /^((hq|br\d+)-)?(owner|manager|staff|kitchen)@vietorder\.local$/.test(user.email)));
}

function dataForBranch(branchId: string, branches = readBranchRegistry()) {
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

function readInitialData(branchId: string, branches = readBranchRegistry()) {
  const raw = localStorage.getItem(storageKeyForBranch(branchId));
  if (!raw) return dataForBranch(branchId, branches);
  try {
    const parsed = JSON.parse(raw) as AppData;
    return enrichCatalogTranslations(mergeSeedCatalog(migrateData(parsed)));
  } catch {
    return dataForBranch(branchId, branches);
  }
}

function migrateData(parsed: AppData) {
  const seed = createSeedData();
  const organization = parsed.organization || seed.organization;
  const branches = readBranchRegistry();
  const integrationMap = new Map(seed.integrations.map((integration) => [integration.platform, integration]));
  (parsed.integrations || []).forEach((integration) => integrationMap.set(integration.platform, { ...integrationMap.get(integration.platform), ...integration }));
  const integrations = [...integrationMap.values()];
  const platformDefaults = (methodId: string) => (
    methodId === "FOODPANDA" ? ["FOODPANDA" as const]
      : methodId === "UBEREATS" ? ["UBEREATS" as const]
        : methodId === "LINE_PAY" ? ["LINE_PAY" as const]
          : methodId === "JKO_PAY" ? ["JKO_PAY" as const]
            : []
  );
  const paymentMethodMap = new Map(seed.store.paymentMethods.map((method) => [method.id, method]));
  (parsed.store.paymentMethods || []).forEach((method) => {
    paymentMethodMap.set(method.id, {
      ...paymentMethodMap.get(method.id),
      ...method,
      linkedPlatforms: method.linkedPlatforms || platformDefaults(method.id),
    });
  });
  const store = {
    ...seed.store,
    ...parsed.store,
    cancelPin: parsed.store.cancelPin || seed.store.cancelPin,
    enabledOrderTypes: parsed.store.enabledOrderTypes || seed.store.enabledOrderTypes,
    paymentMethods: [...paymentMethodMap.values()].map((method) => ({ ...method, linkedPlatforms: method.linkedPlatforms || platformDefaults(method.id) })),
  };
  const branch = branches.find((candidate) => candidate.id === store.id) || seed.branches[0];
  const users = shouldReplaceDefaultUsers(parsed.users) ? scopedDefaultUsers(branch, seed.users) : parsed.users || scopedDefaultUsers(branch, seed.users);
  store.paymentMethods = store.paymentMethods.map((method) => ({
    ...method,
    availableInPos: method.availableInPos ?? true,
    availableInQr: method.id === "CASH" && (parsed.catalogVersion || 0) < 6
      ? true
      : method.availableInQr ?? (method.id === "CASH" || Boolean(method.linkedPlatforms?.some((platform) => platform === "LINE_PAY" || platform === "JKO_PAY"))),
  }));
  const legacyNotes = (parsed.productNoteOptions || []) as Array<ProductNoteOption & { productId?: string }>;
  if (!parsed.productNoteGroups && legacyNotes.some((note) => note.productId)) {
    const noteByLabel = new Map<string, ProductNoteOption>();
    const productNoteMap = new Map<string, string[]>();
    legacyNotes.forEach((note, index) => {
      const key = note.label.trim();
      if (!key) return;
      if (!noteByLabel.has(key)) {
        noteByLabel.set(key, {
          id: note.id || id("note"),
          storeId: parsed.store.id,
          label: key,
          priceDelta: note.priceDelta ?? 0,
          sortOrder: note.sortOrder ?? index,
          isActive: note.isActive ?? true,
        });
      }
      if (note.productId) {
        const list = productNoteMap.get(note.productId) || [];
        list.push(noteByLabel.get(key)!.id);
        productNoteMap.set(note.productId, list);
      }
    });
    return {
      ...parsed,
      organization,
      branches,
      integrations,
      store,
      users,
      productNoteOptions: [...noteByLabel.values()],
      productNoteGroups: [...productNoteMap.entries()].map(([productId, noteOptionIds], index) => ({
        id: id("group"),
        storeId: parsed.store.id,
        name: `${parsed.products.find((product) => product.id === productId)?.nameZh || "商品"}註記`,
        productIds: [productId],
        noteOptionIds: [...new Set(noteOptionIds)],
        selectionMode: "MULTIPLE" as const,
        isRequired: false,
        sortOrder: index + 1,
        isActive: true,
      })),
      printJobs: parsed.printJobs || [],
    };
  }
  return {
    ...parsed,
    organization,
    branches,
    integrations,
    store,
    users,
    productNoteOptions: parsed.productNoteOptions || seed.productNoteOptions,
    productNoteGroups: parsed.productNoteGroups || seed.productNoteGroups,
    printJobs: parsed.printJobs || [],
  };
}

function mergeSeedCatalog(data: AppData) {
  const seed = createSeedData();
  const currentCatalogVersion = 9;

  const legacyProductIds = new Set(["prod-chicken-pho", "prod-pork-rice", "prod-spring-roll", "prod-banh-mi", "prod-coffee"]);
  const legacyNoteIds = new Set(["note-spicy", "note-no-sprout", "note-no-lettuce", "note-no-cilantro"]);
  const legacyGroupIds = new Set(["group-pho-notes", "group-snack-notes"]);
  const legacyProductImageUrls = new Set([
    "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1569058242567-93de6f36f8eb?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1503764654157-72d979d9af2f?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1562967916-eb82221dfb36?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1534766555764-ce878a5e3a2b?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1600628421066-f6bda6a7b976?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1619096252214-ef06c45683e3?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=700&q=80",
    "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=700&q=80",
    "https://upload.wikimedia.org/wikipedia/commons/e/e1/Pho_bo.jpg",
    "https://bizweb.dktcdn.net/100/492/284/products/img-4351-1-1.jpg?v=1698687808273",
    "https://assets.platopusretail.com/10000085/d7/a9/d7a9472006b56e6ad53bb1edde7fb50d423b8622d11036075c4d2eea722b6639_thumbnail_512.jpg",
    "https://tophaiphong.com/wp-content/uploads/2020/07/quan-ngon-o-van-cao-hai-phong8.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/7/7f/Bun_Bo_Nam_Bo_20230106_111344.jpg",
    "https://hopvietnamese.co.uk/wp-content/uploads/2025/10/crispy-noodle.png",
    "https://hopvietnamese.co.uk/wp-content/uploads/2025/10/pork-noodle.png",
    "https://tophaiphong.com/wp-content/uploads/2020/07/quan-ngon-van-cao-hai-phong-9-1.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/1/17/East-asian-food-spring-rolls-3.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/0/05/Banh_Xeo%2C_Eden_Center.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/a/ab/Fried_Krupuk_Udang.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/8/8e/Pumpkin_Croquette_-_Goemon_Ramen_Bar_2025-12-10.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/6/64/Fishcake_on_salad.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/4/41/Banh_mi_from_Lee%27s_Sandwiches_in_Falls_Church.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/b/b7/Viet-coffee.jpg",
    "https://hopvietnamese.co.uk/wp-content/uploads/2025/11/coconut-creme-black.png",
    "https://upload.wikimedia.org/wikipedia/commons/d/df/Coconut_drink.jpg",
  ]);
  const includesAllIds = <T extends { id: string }>(current: T[], incoming: T[]) => {
    const ids = new Set(current.map((item) => item.id));
    return incoming.every((item) => ids.has(item.id));
  };
  const seedProductImagesComplete = seed.products.every((product) => {
    if (!product.imageUrl) return true;
    return Boolean((data.products || []).find((candidate) => candidate.id === product.id)?.imageUrl);
  });
  const needsSeedMerge = (data.catalogVersion || 0) < currentCatalogVersion
    || !includesAllIds(data.categories || [], seed.categories)
    || !includesAllIds(data.products || [], seed.products)
    || !includesAllIds(data.productNoteOptions || [], seed.productNoteOptions)
    || !includesAllIds(data.productNoteGroups || [], seed.productNoteGroups)
    || !seedProductImagesComplete;

  if (!needsSeedMerge) return { ...data, catalogVersion: currentCatalogVersion };

  const union = <T,>(current: T[] = [], incoming: T[] = []) => [...new Set([...current, ...incoming])];
  const mergeById = <T extends { id: string }>(current: T[], incoming: T[], merge: (current: T, incoming: T) => T) => {
    const map = new Map(current.map((item) => [item.id, item]));
    incoming.forEach((item) => {
      const existing = map.get(item.id);
      map.set(item.id, existing ? merge(existing, item) : item);
    });
    return [...map.values()];
  };
  return {
    ...data,
    catalogVersion: currentCatalogVersion,
    categories: mergeById(data.categories || [], seed.categories, (current, incoming) => ({ ...incoming, ...current })),
    products: mergeById((data.products || []).filter((product) => !legacyProductIds.has(product.id)), seed.products, (current, incoming) => ({
      ...incoming,
      ...current,
      imageUrl: current.imageUrl && !legacyProductImageUrls.has(current.imageUrl) ? current.imageUrl : incoming.imageUrl,
    })),
    productNoteOptions: mergeById((data.productNoteOptions || []).filter((note) => !legacyNoteIds.has(note.id)), seed.productNoteOptions, (current, incoming) => ({
      ...incoming,
      ...current,
      priceDelta: current.priceDelta ?? incoming.priceDelta ?? 0,
    })),
    productNoteGroups: mergeById((data.productNoteGroups || []).filter((group) => !legacyGroupIds.has(group.id)), seed.productNoteGroups, (current, incoming) => ({
      ...incoming,
      ...current,
      productIds: union(current.productIds, incoming.productIds),
      noteOptionIds: union(current.noteOptionIds, incoming.noteOptionIds),
      selectionMode: current.selectionMode || incoming.selectionMode,
      isRequired: current.isRequired ?? incoming.isRequired,
    })),
  };
}

function enrichCatalogTranslations(data: AppData) {
  const seed = createSeedData();
  const seedCategories = new Map(seed.categories.map((category) => [category.id, category]));
  const seedProducts = new Map(seed.products.map((product) => [product.id, product]));
  const seedNotes = new Map(seed.productNoteOptions.map((note) => [note.id, note]));
  const seedGroups = new Map(seed.productNoteGroups.map((group) => [group.id, group]));
  return {
    ...data,
    categories: (data.categories || []).map((category) => {
      const seedCategory = seedCategories.get(category.id);
      if (!seedCategory) return category;
      return {
        ...category,
        nameEn: category.nameEn || seedCategory.nameEn,
        nameVi: category.nameVi || seedCategory.nameVi,
        nameJa: category.nameJa || seedCategory.nameJa,
        nameKo: category.nameKo || seedCategory.nameKo,
        nameTh: category.nameTh || seedCategory.nameTh,
        nameMs: category.nameMs || seedCategory.nameMs,
      };
    }),
    products: (data.products || []).map((product) => {
      const seedProduct = seedProducts.get(product.id);
      if (!seedProduct) return product;
      return {
        ...product,
        nameEn: product.nameEn || seedProduct.nameEn,
        nameVi: product.nameVi || seedProduct.nameVi,
        nameJa: product.nameJa || seedProduct.nameJa,
        nameKo: product.nameKo || seedProduct.nameKo,
        nameTh: product.nameTh || seedProduct.nameTh,
        nameMs: product.nameMs || seedProduct.nameMs,
      };
    }),
    productNoteOptions: (data.productNoteOptions || []).map((note) => {
      const seedNote = seedNotes.get(note.id);
      if (!seedNote) return note;
      return {
        ...note,
        labelEn: note.labelEn || seedNote.labelEn,
        labelVi: note.labelVi || seedNote.labelVi,
        labelJa: note.labelJa || seedNote.labelJa,
        labelKo: note.labelKo || seedNote.labelKo,
        labelTh: note.labelTh || seedNote.labelTh,
        labelMs: note.labelMs || seedNote.labelMs,
        priceDelta: note.priceDelta ?? seedNote.priceDelta ?? 0,
      };
    }),
    productNoteGroups: (data.productNoteGroups || []).map((group) => {
      const seedGroup = seedGroups.get(group.id);
      return {
        ...group,
        nameEn: group.nameEn || seedGroup?.nameEn,
        nameVi: group.nameVi || seedGroup?.nameVi,
        nameJa: group.nameJa || seedGroup?.nameJa,
        nameKo: group.nameKo || seedGroup?.nameKo,
        nameTh: group.nameTh || seedGroup?.nameTh,
        nameMs: group.nameMs || seedGroup?.nameMs,
        selectionMode: group.selectionMode || seedGroup?.selectionMode || "MULTIPLE",
        isRequired: group.isRequired ?? seedGroup?.isRequired ?? false,
      };
    }),
  };
}

function nextOrderNo(orders: Order[]) {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date()).replaceAll("-", "");
  const count = orders.filter((order) => order.orderNo.startsWith(date)).length + 1;
  return `${date}-${String(count).padStart(4, "0")}`;
}

function audit(data: AppData, user: User | null, action: string, entityType: string, entityId?: string) {
  data.auditLogs.unshift({
    id: id("audit"),
    storeId: data.store.id,
    userId: user?.id,
    action,
    entityType,
    entityId,
    createdAt: new Date().toISOString(),
  });
}

function printPayload(order: Order, type: "KITCHEN_TICKET" | "RECEIPT") {
  const lines = [
    type === "KITCHEN_TICKET" ? "廚房單" : "收據",
    `訂單：${order.orderNo}`,
    `類型：${order.orderType}`,
    order.tableNo ? `桌號：${order.tableNo}` : "",
    ...order.items.map((item) => `${item.quantity}x ${item.productNameZhSnapshot}${item.note ? ` / ${item.note}` : ""}`),
    order.note ? `備註：${order.note}` : "",
    `金額：${order.finalAmount}`,
  ].filter(Boolean);
  return lines.join("\n");
}

function enqueuePrintJob(data: AppData, order: Order, type: "KITCHEN_TICKET" | "RECEIPT") {
  data.printJobs ||= [];
  data.printJobs.unshift({
    id: id("print"),
    storeId: order.storeId,
    orderId: order.id,
    type,
    status: "PENDING",
    payload: printPayload(order, type),
    createdAt: new Date().toISOString(),
  });
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const initialBranches = readBranchRegistry();
  const initialBranchId = branchFromPath() || localStorage.getItem(SELECTED_BRANCH_KEY) || initialBranches[0]?.id || createSeedData().store.id;
  const [branches, setBranches] = useState<Branch[]>(initialBranches);
  const [selectedBranchId, setSelectedBranchId] = useState(initialBranchId);
  const [data, setData] = useState<AppData>(() => readInitialData(initialBranchId, initialBranches));
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => localStorage.getItem(sessionKeyForBranch(initialBranchId)) || localStorage.getItem(SESSION_KEY));
  const latestDataRef = useRef(data);
  const syncReadyRef = useRef(false);
  const applyingRemoteRef = useRef(false);
  const currentUser = useMemo(() => data.users.find((user) => user.id === currentUserId) || null, [data.users, currentUserId]);
  const syncEndpoint = `${SYNC_ENDPOINT}?branch=${encodeURIComponent(selectedBranchId)}`;

  useEffect(() => {
    latestDataRef.current = data;
    localStorage.setItem(storageKeyForBranch(selectedBranchId), JSON.stringify(data));
    if (!syncReadyRef.current || applyingRemoteRef.current) return;
    void fetch(syncEndpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).catch(() => undefined);
  }, [data, selectedBranchId, syncEndpoint]);

  useEffect(() => {
    let cancelled = false;
    syncReadyRef.current = false;
    async function pullRemoteData() {
      try {
        const response = await fetch(syncEndpoint, { cache: "no-store" });
        if (response.status === 404) {
          syncReadyRef.current = true;
          await fetch(syncEndpoint, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(latestDataRef.current),
          });
          return;
        }
        if (!response.ok) return;
        const remote = enrichCatalogTranslations(mergeSeedCatalog(migrateData(await response.json() as AppData)));
        if (cancelled) return;
        if (JSON.stringify(remote) !== JSON.stringify(latestDataRef.current)) {
          applyingRemoteRef.current = true;
          latestDataRef.current = remote;
          setData(remote);
          window.setTimeout(() => {
            applyingRemoteRef.current = false;
          }, 0);
        }
        syncReadyRef.current = true;
      } catch {
        syncReadyRef.current = false;
      }
    }
    void pullRemoteData();
    const interval = window.setInterval(pullRemoteData, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [syncEndpoint]);

  function mutate(mutator: (draft: AppData) => void) {
    setData((current) => {
      const draft = structuredClone(current);
      mutator(draft);
      return draft;
    });
  }

  const value: StoreContextValue = {
    data,
    branches,
    selectedBranchId,
    currentUser,
    selectBranch(branchId) {
      const nextBranches = readBranchRegistry();
      const branch = nextBranches.find((candidate) => candidate.id === branchId) || nextBranches[0];
      if (!branch) return;
      setBranches(nextBranches);
      setSelectedBranchId(branch.id);
      localStorage.setItem(SELECTED_BRANCH_KEY, branch.id);
      const nextData = readInitialData(branch.id, nextBranches);
      latestDataRef.current = nextData;
      setData(nextData);
      setCurrentUserId(localStorage.getItem(sessionKeyForBranch(branch.id)));
    },
    async login(email, password) {
      const passwordHash = await hashPassword(password);
      const user = data.users.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase() && candidate.passwordHash === passwordHash && candidate.isActive);
      if (!user) return false;
      setCurrentUserId(user.id);
      localStorage.setItem(sessionKeyForBranch(selectedBranchId), user.id);
      localStorage.setItem(SESSION_KEY, user.id);
      return true;
    },
    logout() {
      setCurrentUserId(null);
      localStorage.removeItem(sessionKeyForBranch(selectedBranchId));
      localStorage.removeItem(SESSION_KEY);
    },
    resetDemoData() {
      const seeded = dataForBranch(selectedBranchId, branches);
      setData(seeded);
      setCurrentUserId(null);
      localStorage.removeItem(sessionKeyForBranch(selectedBranchId));
      localStorage.removeItem(SESSION_KEY);
      localStorage.setItem(storageKeyForBranch(selectedBranchId), JSON.stringify(seeded));
    },
    requestCustomerPayment(orderId, paymentMethod) {
      mutate((draft) => {
        const order = draft.orders.find((candidate) => candidate.id === orderId);
        if (!order || order.paidAt || ["CANCELLED", "VOIDED"].includes(order.status)) return;
        order.requestedPaymentMethod = paymentMethod;
        order.updatedAt = new Date().toISOString();
        audit(draft, currentUser, "REQUEST_CUSTOMER_PAYMENT", "Order", order.id);
      });
    },
    recordOnlinePayment(orderId, paymentMethod, referenceNo) {
      mutate((draft) => {
        const order = draft.orders.find((candidate) => candidate.id === orderId);
        if (!order || order.paidAt || ["CANCELLED", "VOIDED"].includes(order.status)) return;
        const now = new Date().toISOString();
        order.discountAmount = 0;
        order.finalAmount = order.totalAmount;
        order.requestedPaymentMethod = paymentMethod;
        order.paidAt = now;
        order.updatedAt = now;
        draft.payments.unshift({
          id: id("payment"),
          orderId: order.id,
          method: paymentMethod,
          amount: order.finalAmount,
          receivedAmount: order.finalAmount,
          changeAmount: 0,
          referenceNo: referenceNo || `QR-${paymentMethod}-${Date.now()}`,
          note: "QR 線上支付",
          createdAt: now,
        });
        enqueuePrintJob(draft, order, "RECEIPT");
        audit(draft, currentUser, "QR_ONLINE_PAYMENT", "Order", order.id);
      });
    },
    createOrder(input) {
      const items: OrderItem[] = input.items.map((draftItem) => {
        const product = data.products.find((candidate) => candidate.id === draftItem.productId);
        if (!product || !product.isActive) throw new Error("商品不存在或已停用");
        const quantity = Math.max(1, Math.trunc(draftItem.quantity));
        const selectedNotes = (draftItem.noteOptionIds || [])
          .map((noteId) => data.productNoteOptions.find((note) => note.id === noteId && note.isActive))
          .filter(Boolean) as ProductNoteOption[];
        const noteAdjustmentAmount = selectedNotes.reduce((sum, note) => sum + (note.priceDelta || 0), 0);
        const unitPrice = Math.max(0, product.price + noteAdjustmentAmount);
        return {
          id: id("item"),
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
          note: draftItem.note?.trim() || undefined,
        };
      });
      const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
      const now = new Date().toISOString();
      const created: Order = {
        id: id("order"),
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
        createdByUserId: currentUser?.id,
        items,
        createdAt: now,
        updatedAt: now,
      };
      mutate((draft) => {
        draft.orders.unshift(created);
        enqueuePrintJob(draft, created, "KITCHEN_TICKET");
        audit(draft, currentUser, "CREATE_ORDER", "Order", created.id);
      });
      return created;
    },
    updateOrderStatus(orderId, status) {
      mutate((draft) => {
        const order = draft.orders.find((candidate) => candidate.id === orderId);
        if (!order || order.status === "CANCELLED" || order.status === "VOIDED" || order.status === "COMPLETED") return;
        order.status = status;
        order.updatedAt = new Date().toISOString();
        audit(draft, currentUser, "UPDATE_ORDER_STATUS", "Order", order.id);
      });
    },
    cancelOrder(orderId, reason) {
      mutate((draft) => {
        const order = draft.orders.find((candidate) => candidate.id === orderId);
        if (!order || order.status === "CANCELLED" || order.status === "VOIDED") return;
        order.status = "CANCELLED";
        order.note = [order.note, reason].filter(Boolean).join(" / ");
        order.cancelledAt = new Date().toISOString();
        order.updatedAt = order.cancelledAt;
        audit(draft, currentUser, "CANCEL_ORDER", "Order", order.id);
      });
    },
    checkoutOrder(orderId, input) {
      mutate((draft) => {
        const order = draft.orders.find((candidate) => candidate.id === orderId);
        if (!order || order.paidAt || ["CANCELLED", "VOIDED"].includes(order.status)) return;
        const discountAmount = clampDiscount(input.discountAmount, order.totalAmount);
        const finalAmount = order.totalAmount - discountAmount;
        const receivedAmount = input.paymentMethod === "CASH" ? Math.max(finalAmount, Math.trunc(input.receivedAmount || 0)) : finalAmount;
        const changeAmount = input.paymentMethod === "CASH" ? receivedAmount - finalAmount : 0;
        const now = new Date().toISOString();
        order.discountAmount = discountAmount;
        order.finalAmount = finalAmount;
        order.paidAt = now;
        order.paidByUserId = currentUser?.id;
        order.updatedAt = now;
        draft.payments.unshift({
          id: id("payment"),
          orderId: order.id,
          method: input.paymentMethod,
          amount: finalAmount,
          receivedAmount,
          changeAmount,
          referenceNo: input.referenceNo?.trim() || undefined,
          note: input.note?.trim() || undefined,
          createdByUserId: currentUser?.id,
          createdAt: now,
        });
        enqueuePrintJob(draft, order, "RECEIPT");
        audit(draft, currentUser, "CHECKOUT_ORDER", "Order", order.id);
      });
    },
    upsertProduct(input) {
      const parsed = productSchema.parse({
        categoryId: input.categoryId,
        nameZh: input.nameZh,
        nameVi: input.nameVi,
        nameEn: input.nameEn,
        nameJa: input.nameJa,
        nameKo: input.nameKo,
        nameTh: input.nameTh,
        nameMs: input.nameMs,
        mnemonicCode: input.mnemonicCode?.trim().toUpperCase(),
        description: input.description,
        price: input.price,
        imageUrl: normalizeSafeImageUrl(input.imageUrl),
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      });
      mutate((draft) => {
        const existing = input.id ? draft.products.find((product) => product.id === input.id) : undefined;
        if (existing) Object.assign(existing, parsed, { imageUrl: normalizeSafeImageUrl(parsed.imageUrl) || undefined });
        else draft.products.push({ id: id("prod"), storeId: draft.store.id, ...parsed, imageUrl: normalizeSafeImageUrl(parsed.imageUrl) || undefined });
        audit(draft, currentUser, existing ? "UPDATE_PRODUCT" : "CREATE_PRODUCT", "Product", existing?.id);
      });
    },
    toggleProduct(productId) {
      mutate((draft) => {
        const product = draft.products.find((candidate) => candidate.id === productId);
        if (!product) return;
        product.isActive = !product.isActive;
        audit(draft, currentUser, "TOGGLE_PRODUCT", "Product", product.id);
      });
    },
    deleteProduct(productId) {
      mutate((draft) => {
        const product = draft.products.find((candidate) => candidate.id === productId);
        draft.products = draft.products.filter((candidate) => candidate.id !== productId);
        draft.productNoteGroups = (draft.productNoteGroups || [])
          .map((group) => ({ ...group, productIds: group.productIds.filter((id) => id !== productId) }))
          .filter((group) => group.productIds.length > 0);
        audit(draft, currentUser, "DELETE_PRODUCT", "Product", product?.id || productId);
      });
    },
    upsertProductNoteOption(input) {
      const parsed = productNoteOptionSchema.parse({
        label: input.label.trim(),
        labelVi: input.labelVi,
        labelEn: input.labelEn,
        labelJa: input.labelJa,
        labelKo: input.labelKo,
        labelTh: input.labelTh,
        labelMs: input.labelMs,
        priceDelta: input.priceDelta ?? 0,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      });
      mutate((draft) => {
        draft.productNoteOptions ||= [];
        const existing = input.id ? draft.productNoteOptions.find((note) => note.id === input.id) : undefined;
        if (existing) Object.assign(existing, parsed);
        else draft.productNoteOptions.push({ id: id("note"), storeId: draft.store.id, ...parsed });
        audit(draft, currentUser, existing ? "UPDATE_PRODUCT_NOTE" : "CREATE_PRODUCT_NOTE", "ProductNoteOption", existing?.id);
      });
    },
    deleteProductNoteOption(noteOptionId) {
      mutate((draft) => {
        const note = (draft.productNoteOptions || []).find((candidate) => candidate.id === noteOptionId);
        draft.productNoteOptions = (draft.productNoteOptions || []).filter((candidate) => candidate.id !== noteOptionId);
        draft.productNoteGroups = (draft.productNoteGroups || []).map((group) => ({
          ...group,
          noteOptionIds: group.noteOptionIds.filter((id) => id !== noteOptionId),
        }));
        audit(draft, currentUser, "DELETE_PRODUCT_NOTE", "ProductNoteOption", note?.id || noteOptionId);
      });
    },
    upsertProductNoteGroup(input) {
      const parsed = productNoteGroupSchema.parse({
        name: input.name.trim(),
        nameVi: input.nameVi,
        nameEn: input.nameEn,
        nameJa: input.nameJa,
        nameKo: input.nameKo,
        nameTh: input.nameTh,
        nameMs: input.nameMs,
        productIds: input.productIds,
        noteOptionIds: input.noteOptionIds,
        selectionMode: input.selectionMode || "MULTIPLE",
        isRequired: input.isRequired ?? false,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      });
      mutate((draft) => {
        draft.productNoteGroups ||= [];
        const existing = input.id ? draft.productNoteGroups.find((group) => group.id === input.id) : undefined;
        if (existing) Object.assign(existing, parsed);
        else draft.productNoteGroups.push({ id: id("group"), storeId: draft.store.id, ...parsed });
        audit(draft, currentUser, existing ? "UPDATE_PRODUCT_NOTE_GROUP" : "CREATE_PRODUCT_NOTE_GROUP", "ProductNoteGroup", existing?.id);
      });
    },
    deleteProductNoteGroup(noteGroupId) {
      mutate((draft) => {
        const group = (draft.productNoteGroups || []).find((candidate) => candidate.id === noteGroupId);
        draft.productNoteGroups = (draft.productNoteGroups || []).filter((candidate) => candidate.id !== noteGroupId);
        audit(draft, currentUser, "DELETE_PRODUCT_NOTE_GROUP", "ProductNoteGroup", group?.id || noteGroupId);
      });
    },
    toggleProductNoteGroup(noteGroupId) {
      mutate((draft) => {
        draft.productNoteGroups ||= [];
        const group = draft.productNoteGroups.find((candidate) => candidate.id === noteGroupId);
        if (!group) return;
        group.isActive = !group.isActive;
        audit(draft, currentUser, "TOGGLE_PRODUCT_NOTE_GROUP", "ProductNoteGroup", group.id);
      });
    },
    importProductsFromRows(rows) {
      mutate((draft) => {
        rows.forEach((row, index) => {
          const nameZh = row.name_zh || row["中文名稱"];
          if (!nameZh) return;
          const categoryName = row.category_name_zh || row["分類"] || "未分類";
          let category = draft.categories.find((candidate) => candidate.id === row.category_id || candidate.nameZh === categoryName);
          if (!category) {
            category = {
              id: row.category_id || id("cat"),
              storeId: draft.store.id,
              nameZh: categoryName,
              nameEn: row.category_name_en || undefined,
              nameVi: row.category_name_vi || undefined,
              nameJa: row.category_name_ja || undefined,
              nameKo: row.category_name_ko || undefined,
              nameTh: row.category_name_th || undefined,
              nameMs: row.category_name_ms || undefined,
              sortOrder: draft.categories.length + 1,
              isActive: true,
            };
            draft.categories.push(category);
          } else {
            category.nameEn = row.category_name_en || category.nameEn;
            category.nameVi = row.category_name_vi || category.nameVi;
            category.nameJa = row.category_name_ja || category.nameJa;
            category.nameKo = row.category_name_ko || category.nameKo;
            category.nameTh = row.category_name_th || category.nameTh;
            category.nameMs = row.category_name_ms || category.nameMs;
          }
          const existing = draft.products.find((product) => product.id === row.id || product.nameZh === nameZh);
          const product: Product = {
            id: existing?.id || row.id || id("prod"),
            storeId: draft.store.id,
            categoryId: category.id,
            nameZh,
            nameEn: row.name_en || row["英文名稱"] || undefined,
            nameVi: row.name_vi || row["越文名稱"] || undefined,
            nameJa: row.name_ja || undefined,
            nameKo: row.name_ko || undefined,
            nameTh: row.name_th || undefined,
            nameMs: row.name_ms || undefined,
            description: row.description || row["備註"] || undefined,
            imageUrl: normalizeSafeImageUrl(row.image_url) || undefined,
            mnemonicCode: row.mnemonic_code || undefined,
            price: Number(String(row.price || row["價格"] || "0").replace(/[$,]/g, "")) || 0,
            sortOrder: Number(row.sort_order || index + 1),
            isActive: asBoolean(row.is_active, true),
          };
          if (existing) Object.assign(existing, product);
          else draft.products.push(product);
        });
        audit(draft, currentUser, "IMPORT_PRODUCTS", "Product");
      });
    },
    importNotesFromRows(rows) {
      mutate((draft) => {
        rows.forEach((row, index) => {
          const rowId = String(row.id || "").trim();
          const label = row.label || row["註記內容"];
          if (!label) return;
          const existing = draft.productNoteOptions.find((note) => (rowId && note.id === rowId) || note.label === label);
          const note: ProductNoteOption = {
            id: existing?.id || rowId || id("note"),
            storeId: draft.store.id,
            label,
            labelEn: row.label_en || undefined,
            labelVi: row.label_vi || undefined,
            labelJa: row.label_ja || undefined,
            labelKo: row.label_ko || undefined,
            labelTh: row.label_th || undefined,
            labelMs: row.label_ms || undefined,
            priceDelta: Number(String(row.price_delta || row["金額"] || "0").replace(/[$,]/g, "")) || 0,
            sortOrder: Number(row.sort_order || index + 1),
            isActive: asBoolean(row.is_active, true),
          };
          if (existing) Object.assign(existing, note);
          else draft.productNoteOptions.push(note);
        });
        audit(draft, currentUser, "IMPORT_PRODUCT_NOTES", "ProductNoteOption");
      });
    },
    importNoteGroupsFromRows(rows) {
      mutate((draft) => {
        rows.forEach((row, index) => {
          const rowId = String(row.id || "").trim();
          const name = row.name || row["群組名稱"];
          if (!name) return;
          const productIds = splitList(row.product_names || row.product_ids || row["套用商品"])
            .map((value) => draft.products.find((product) => product.id === value || product.nameZh === value)?.id)
            .filter(Boolean) as string[];
          const noteOptionIds = splitList(row.note_labels || row.note_option_ids || row["包含註記"])
            .map((value) => draft.productNoteOptions.find((note) => note.id === value || note.label === value)?.id)
            .filter(Boolean) as string[];
          if (productIds.length === 0 || noteOptionIds.length === 0) return;
          const existing = draft.productNoteGroups.find((group) => (rowId && group.id === rowId) || group.name === name);
          const group: ProductNoteGroup = {
            id: existing?.id || rowId || id("group"),
            storeId: draft.store.id,
            name,
            nameEn: row.name_en || undefined,
            nameVi: row.name_vi || undefined,
            nameJa: row.name_ja || undefined,
            nameKo: row.name_ko || undefined,
            nameTh: row.name_th || undefined,
            nameMs: row.name_ms || undefined,
            productIds,
            noteOptionIds,
            selectionMode: row.selection_mode === "single" || row.selection_mode === "SINGLE" || row["選擇模式"] === "單選" ? "SINGLE" : "MULTIPLE",
            isRequired: asBoolean(row.is_required || row["必填"], false),
            sortOrder: Number(row.sort_order || index + 1),
            isActive: asBoolean(row.is_active, true),
          };
          if (existing) Object.assign(existing, group);
          else draft.productNoteGroups.push(group);
        });
        audit(draft, currentUser, "IMPORT_PRODUCT_NOTE_GROUPS", "ProductNoteGroup");
      });
    },
    toggleProductNoteOption(noteOptionId) {
      mutate((draft) => {
        draft.productNoteOptions ||= [];
        const note = draft.productNoteOptions.find((candidate) => candidate.id === noteOptionId);
        if (!note) return;
        note.isActive = !note.isActive;
        audit(draft, currentUser, "TOGGLE_PRODUCT_NOTE", "ProductNoteOption", note.id);
      });
    },
    upsertCategory(input) {
      const parsed = categorySchema.parse({
        nameZh: input.nameZh,
        nameVi: input.nameVi,
        nameEn: input.nameEn,
        nameJa: input.nameJa,
        nameKo: input.nameKo,
        nameTh: input.nameTh,
        nameMs: input.nameMs,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      });
      mutate((draft) => {
        const existing = input.id ? draft.categories.find((category) => category.id === input.id) : undefined;
        if (existing) Object.assign(existing, parsed);
        else draft.categories.push({ id: id("cat"), storeId: draft.store.id, ...parsed });
        audit(draft, currentUser, existing ? "UPDATE_CATEGORY" : "CREATE_CATEGORY", "Category", existing?.id);
      });
    },
    toggleCategory(categoryId) {
      mutate((draft) => {
        const category = draft.categories.find((candidate) => candidate.id === categoryId);
        if (!category) return;
        category.isActive = !category.isActive;
        audit(draft, currentUser, "TOGGLE_CATEGORY", "Category", category.id);
      });
    },
    deleteCategory(categoryId) {
      let deleted = false;
      mutate((draft) => {
        if (draft.products.some((product) => product.categoryId === categoryId)) return;
        const category = draft.categories.find((candidate) => candidate.id === categoryId);
        draft.categories = draft.categories.filter((candidate) => candidate.id !== categoryId);
        deleted = true;
        audit(draft, currentUser, "DELETE_CATEGORY", "Category", category?.id || categoryId);
      });
      return deleted;
    },
    updateStoreSettings(input) {
      if (!canManageStoreSettings(currentUser)) return;
      if (!/^\d{4}$/.test(input.cancelPin)) throw new Error("PIN must be 4 digits");
      mutate((draft) => {
        draft.store.cancelPin = input.cancelPin;
        draft.store.enabledOrderTypes = input.enabledOrderTypes.length > 0 ? input.enabledOrderTypes : ["TAKEOUT"];
        audit(draft, currentUser, "UPDATE_STORE_SETTINGS", "Store", draft.store.id);
      });
    },
    upsertPaymentMethod(input) {
      if (!canManageStoreSettings(currentUser)) return;
      mutate((draft) => {
        draft.store.paymentMethods ||= [];
        const existing = input.id ? draft.store.paymentMethods.find((method) => method.id === input.id) : undefined;
        const next = {
          label: input.label.trim(),
          isActive: input.isActive ?? true,
          linkedPlatforms: input.linkedPlatforms || [],
          availableInPos: input.availableInPos ?? true,
          availableInQr: input.availableInQr ?? false,
        };
        if (existing) Object.assign(existing, next);
        else draft.store.paymentMethods.push({ id: id("pay"), ...next });
        audit(draft, currentUser, existing ? "UPDATE_PAYMENT_METHOD" : "CREATE_PAYMENT_METHOD", "PaymentMethod", existing?.id);
      });
    },
    deletePaymentMethod(paymentMethodId) {
      if (!canManageStoreSettings(currentUser)) return;
      mutate((draft) => {
        draft.store.paymentMethods = (draft.store.paymentMethods || []).filter((method) => method.id !== paymentMethodId);
        audit(draft, currentUser, "DELETE_PAYMENT_METHOD", "PaymentMethod", paymentMethodId);
      });
    },
    upsertBranch(input) {
      mutate((draft) => {
        if (!canManageHeadquarters(currentUser, draft)) return;
        draft.branches ||= [];
        const existing = input.id ? draft.branches.find((branch) => branch.id === input.id) : undefined;
        const next = {
          organizationId: draft.organization.id,
          name: input.name.trim(),
          code: input.code.trim().toUpperCase(),
          isActive: input.isActive,
        };
        if (existing) Object.assign(existing, next);
        else draft.branches.push({ id: id("branch"), ...next });
        const nextBranches = draft.branches;
        writeBranchRegistry(nextBranches);
        setBranches(nextBranches);
        const branch = existing || draft.branches[draft.branches.length - 1];
        if (branch && !localStorage.getItem(storageKeyForBranch(branch.id))) {
          localStorage.setItem(storageKeyForBranch(branch.id), JSON.stringify(dataForBranch(branch.id, nextBranches)));
        }
        audit(draft, currentUser, existing ? "UPDATE_BRANCH" : "CREATE_BRANCH", "Branch", existing?.id);
      });
    },
    deleteBranch(branchId) {
      mutate((draft) => {
        if (!canManageHeadquarters(currentUser, draft)) return;
        if (branchId === draft.store.id) return;
        draft.branches = (draft.branches || []).filter((branch) => branch.id !== branchId);
        writeBranchRegistry(draft.branches);
        setBranches(draft.branches);
        audit(draft, currentUser, "DELETE_BRANCH", "Branch", branchId);
      });
    },
    updateIntegration(input) {
      if (!canManageStoreSettings(currentUser)) return;
      mutate((draft) => {
        draft.integrations ||= [];
        const existing = draft.integrations.find((integration) => integration.platform === input.platform);
        if (existing) Object.assign(existing, input);
        else draft.integrations.push(input);
        audit(draft, currentUser, "UPDATE_INTEGRATION", "Integration", input.platform);
      });
    },
    async upsertUser(input) {
      if (!canManageStoreSettings(currentUser)) return;
      const passwordHash = input.password ? await hashPassword(input.password) : undefined;
      mutate((draft) => {
        const existing = input.id ? draft.users.find((user) => user.id === input.id) : undefined;
        const next = {
          name: input.name.trim(),
          email: input.email.trim(),
          role: input.role,
          isActive: input.isActive,
          ...(passwordHash ? { passwordHash } : {}),
        };
        if (existing) Object.assign(existing, next);
        else draft.users.push({ id: id("user"), storeId: draft.store.id, passwordHash: passwordHash || "", ...next });
        audit(draft, currentUser, existing ? "UPDATE_USER" : "CREATE_USER", "User", existing?.id);
      });
    },
    deleteUser(userId) {
      if (!canManageStoreSettings(currentUser)) return;
      mutate((draft) => {
        const target = draft.users.find((user) => user.id === userId);
        if (target?.role === "OWNER" && draft.users.filter((user) => user.role === "OWNER" && user.isActive && user.id !== userId).length === 0) return;
        draft.users = draft.users.filter((user) => user.id !== userId);
        audit(draft, currentUser, "DELETE_USER", "User", userId);
      });
    },
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
