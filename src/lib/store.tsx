import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { hashPassword } from "./auth";
import { clampDiscount, itemSubtotal } from "./money";
import { createSeedData } from "./seed";
import type { AppData, Category, Order, OrderItem, OrderStatus, OrderType, PaymentMethod, Product, ProductNoteGroup, ProductNoteOption, User } from "./types";

const STORAGE_KEY = "vietorder-data-v1";
const SESSION_KEY = "vietorder-session-user-id";

const productSchema = z.object({
  categoryId: z.string().min(1),
  nameZh: z.string().min(1),
  nameVi: z.string().optional(),
  nameEn: z.string().optional(),
  mnemonicCode: z.string().optional(),
  description: z.string().optional(),
  price: z.coerce.number().int().min(0),
  imageUrl: z.string().url().optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

const categorySchema = z.object({
  nameZh: z.string().min(1),
  nameVi: z.string().optional(),
  nameEn: z.string().optional(),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

const productNoteOptionSchema = z.object({
  label: z.string().min(1),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

const productNoteGroupSchema = z.object({
  name: z.string().min(1),
  productIds: z.array(z.string()).min(1),
  noteOptionIds: z.array(z.string()).min(1),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

interface OrderDraftItem {
  productId: string;
  quantity: number;
  note?: string;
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
  currentUser: User | null;
  login(email: string, password: string): Promise<boolean>;
  logout(): void;
  resetDemoData(): void;
  createOrder(input: CreateOrderInput): Order;
  updateOrderStatus(orderId: string, status: OrderStatus): void;
  cancelOrder(orderId: string, reason?: string): void;
  checkoutOrder(orderId: string, input: { discountAmount: number; paymentMethod: PaymentMethod; receivedAmount?: number; referenceNo?: string; note?: string }): void;
  upsertProduct(input: Partial<Product> & Pick<Product, "categoryId" | "nameZh" | "price">): void;
  toggleProduct(productId: string): void;
  upsertProductNoteOption(input: Partial<ProductNoteOption> & Pick<ProductNoteOption, "label">): void;
  toggleProductNoteOption(noteOptionId: string): void;
  upsertProductNoteGroup(input: Partial<ProductNoteGroup> & Pick<ProductNoteGroup, "name" | "productIds" | "noteOptionIds">): void;
  toggleProductNoteGroup(noteGroupId: string): void;
  upsertCategory(input: Partial<Category> & Pick<Category, "nameZh">): void;
  toggleCategory(categoryId: string): void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

function readInitialData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return createSeedData();
  try {
    const parsed = JSON.parse(raw) as AppData;
    return migrateData(parsed);
  } catch {
    return createSeedData();
  }
}

function migrateData(parsed: AppData) {
  const seed = createSeedData();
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
      productNoteOptions: [...noteByLabel.values()],
      productNoteGroups: [...productNoteMap.entries()].map(([productId, noteOptionIds], index) => ({
        id: id("group"),
        storeId: parsed.store.id,
        name: `${parsed.products.find((product) => product.id === productId)?.nameZh || "商品"}註記`,
        productIds: [productId],
        noteOptionIds: [...new Set(noteOptionIds)],
        sortOrder: index + 1,
        isActive: true,
      })),
    };
  }
  return {
    ...parsed,
    productNoteOptions: parsed.productNoteOptions || seed.productNoteOptions,
    productNoteGroups: parsed.productNoteGroups || seed.productNoteGroups,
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

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => readInitialData());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => localStorage.getItem(SESSION_KEY));
  const currentUser = useMemo(() => data.users.find((user) => user.id === currentUserId) || null, [data.users, currentUserId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  function mutate(mutator: (draft: AppData) => void) {
    setData((current) => {
      const draft = structuredClone(current);
      mutator(draft);
      return draft;
    });
  }

  const value: StoreContextValue = {
    data,
    currentUser,
    async login(email, password) {
      const passwordHash = await hashPassword(password);
      const user = data.users.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase() && candidate.passwordHash === passwordHash && candidate.isActive);
      if (!user) return false;
      setCurrentUserId(user.id);
      localStorage.setItem(SESSION_KEY, user.id);
      return true;
    },
    logout() {
      setCurrentUserId(null);
      localStorage.removeItem(SESSION_KEY);
    },
    resetDemoData() {
      const seeded = createSeedData();
      setData(seeded);
      setCurrentUserId(null);
      localStorage.removeItem(SESSION_KEY);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    },
    createOrder(input) {
      let created!: Order;
      mutate((draft) => {
        const items: OrderItem[] = input.items.map((draftItem) => {
          const product = draft.products.find((candidate) => candidate.id === draftItem.productId);
          if (!product || !product.isActive) throw new Error("商品不存在或已停用");
          const quantity = Math.max(1, Math.trunc(draftItem.quantity));
          return {
            id: id("item"),
            productId: product.id,
            productNameZhSnapshot: product.nameZh,
            productNameViSnapshot: product.nameVi,
            productNameEnSnapshot: product.nameEn,
            unitPrice: product.price,
            quantity,
            subtotal: itemSubtotal(product.price, quantity),
            note: draftItem.note?.trim() || undefined,
          };
        });
        const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
        const now = new Date().toISOString();
        created = {
          id: id("order"),
          storeId: draft.store.id,
          orderNo: nextOrderNo(draft.orders),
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
        draft.orders.unshift(created);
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
        audit(draft, currentUser, "CHECKOUT_ORDER", "Order", order.id);
      });
    },
    upsertProduct(input) {
      const parsed = productSchema.parse({
        categoryId: input.categoryId,
        nameZh: input.nameZh,
        nameVi: input.nameVi,
        nameEn: input.nameEn,
        mnemonicCode: input.mnemonicCode?.trim().toUpperCase(),
        description: input.description,
        price: input.price,
        imageUrl: input.imageUrl || "",
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      });
      mutate((draft) => {
        const existing = input.id ? draft.products.find((product) => product.id === input.id) : undefined;
        if (existing) Object.assign(existing, parsed, { imageUrl: parsed.imageUrl || undefined });
        else draft.products.push({ id: id("prod"), storeId: draft.store.id, ...parsed, imageUrl: parsed.imageUrl || undefined });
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
    upsertProductNoteOption(input) {
      const parsed = productNoteOptionSchema.parse({
        label: input.label.trim(),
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
    upsertProductNoteGroup(input) {
      const parsed = productNoteGroupSchema.parse({
        name: input.name.trim(),
        productIds: input.productIds,
        noteOptionIds: input.noteOptionIds,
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
    toggleProductNoteGroup(noteGroupId) {
      mutate((draft) => {
        draft.productNoteGroups ||= [];
        const group = draft.productNoteGroups.find((candidate) => candidate.id === noteGroupId);
        if (!group) return;
        group.isActive = !group.isActive;
        audit(draft, currentUser, "TOGGLE_PRODUCT_NOTE_GROUP", "ProductNoteGroup", group.id);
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
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
