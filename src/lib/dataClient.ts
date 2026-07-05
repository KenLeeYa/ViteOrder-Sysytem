import type { AppData, Branch, Category, Order, OrderStatus, OrderType, PaymentMethod, Product, ProductNoteGroup, ProductNoteOption, User } from "./types";
import { apiDataClient } from "./apiDataClient";
import { localDataClient } from "./localDataClient";

export type DataMode = "local" | "api";

export type DataClientErrorCode =
  | "API_UNAVAILABLE"
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "NETWORK_TIMEOUT"
  | "DUPLICATE_ORDER"
  | "NOT_FOUND"
  | "UNKNOWN";

export class DataClientError extends Error {
  code: DataClientErrorCode;
  status?: number;
  details?: unknown;
  cause?: unknown;

  constructor(code: DataClientErrorCode, message: string, options: { status?: number; details?: unknown; cause?: unknown } = {}) {
    super(message);
    this.name = "DataClientError";
    this.code = code;
    this.status = options.status;
    this.details = options.details;
    this.cause = options.cause;
  }
}

export interface OrderDraftItem {
  productId: string;
  quantity: number;
  note?: string;
  noteOptionIds?: string[];
}

export interface CreateOrderInput {
  orderType: OrderType;
  source: "STAFF" | "QR_MENU";
  tableNo?: string;
  customerName?: string;
  note?: string;
  items: OrderDraftItem[];
}

export interface CheckoutOrderInput {
  discountAmount: number;
  paymentMethod: PaymentMethod;
  receivedAmount?: number;
  referenceNo?: string;
  note?: string;
}

export interface DataClientContext {
  branchId?: string;
  data?: AppData;
  currentUser?: User | null;
}

export interface DataClient {
  mode: DataMode;

  getSelectedBranchId(): string | null;
  setSelectedBranchId(branchId: string): void | Promise<void>;
  listBranches(): Branch[] | Promise<Branch[]>;
  saveBranches(branches: Branch[]): void | Promise<void>;
  loadData(branchId: string, branches?: Branch[]): AppData | Promise<AppData>;
  saveData(branchId: string, data: AppData): void | Promise<void>;
  pullData(branchId: string): Promise<AppData | null>;
  pushData(branchId: string, data: AppData): Promise<void>;
  ensureBranchData(branchId: string, data: AppData): void | Promise<void>;

  login(input: { email: string; password: string; branchId?: string; data?: AppData }): Promise<User | null>;
  getSession(branchId?: string): string | null | Promise<string | null>;
  logout(branchId?: string): void | Promise<void>;

  listProducts(context?: DataClientContext): Promise<Product[]>;
  createProduct(input: Partial<Product> & Pick<Product, "categoryId" | "nameZh" | "price">, context?: DataClientContext): Promise<Product>;
  updateProduct(productId: string, input: Partial<Product>, context?: DataClientContext): Promise<Product>;
  deleteProduct(productId: string, context?: DataClientContext): Promise<void>;

  listCategories(context?: DataClientContext): Promise<Category[]>;
  createCategory(input: Partial<Category> & Pick<Category, "nameZh">, context?: DataClientContext): Promise<Category>;
  updateCategory(categoryId: string, input: Partial<Category>, context?: DataClientContext): Promise<Category>;
  deleteCategory(categoryId: string, context?: DataClientContext): Promise<void>;

  listProductNoteOptions(context?: DataClientContext): Promise<ProductNoteOption[]>;
  listProductNoteGroups(context?: DataClientContext): Promise<ProductNoteGroup[]>;

  createOrder(input: CreateOrderInput, context?: DataClientContext): Promise<Order>;
  updateOrderStatus(orderId: string, status: OrderStatus, context?: DataClientContext): Promise<Order>;
  checkoutOrder(orderId: string, input: CheckoutOrderInput, context?: DataClientContext): Promise<Order>;
  cancelOrder(orderId: string, reason?: string, context?: DataClientContext): Promise<Order>;
  voidOrder(orderId: string, reason?: string, context?: DataClientContext): Promise<Order>;
  listOrders(context?: DataClientContext): Promise<Order[]>;
  getOrder(orderId: string, context?: DataClientContext): Promise<Order | null>;
  getKitchenOrders(context?: DataClientContext): Promise<Order[]>;

  getDailyDashboard(input: { start: string; end?: string }, context?: DataClientContext): Promise<unknown>;
  getDailyReport(input: { start: string; end?: string }, context?: DataClientContext): Promise<unknown>;
  getProductSalesReport(input: { start: string; end?: string }, context?: DataClientContext): Promise<unknown>;
  exportDailyReportCsv(input: { start: string; end?: string }, context?: DataClientContext): Promise<string>;
  exportProductsCsv(input: { start: string; end?: string }, context?: DataClientContext): Promise<string>;
}

export function currentDataMode(): DataMode {
  return import.meta.env.VITE_DATA_MODE === "api" ? "api" : "local";
}

export function createDataClient(mode: DataMode = currentDataMode()): DataClient {
  return mode === "api" ? apiDataClient : localDataClient;
}

export const dataClient = createDataClient();
