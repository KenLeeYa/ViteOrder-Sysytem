export type Role = "OWNER" | "MANAGER" | "STAFF" | "KITCHEN";
export type OrderStatus =
  | "DRAFT"
  | "PENDING"
  | "PREPARING"
  | "READY"
  | "PAID"
  | "COMPLETED"
  | "CANCELLED"
  | "VOIDED";
export type OrderType = "DINE_IN" | "TAKEOUT" | "DELIVERY";
export type OrderSource = "STAFF" | "QR_MENU" | "FOODPANDA" | "UBEREATS";
export type PaymentMethod = string;

export interface PaymentOption {
  id: string;
  label: string;
  isActive: boolean;
  linkedPlatforms?: IntegrationPlatform[];
  availableInPos?: boolean;
  availableInQr?: boolean;
}

export interface Organization {
  id: string;
  name: string;
}

export interface Branch {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  isActive: boolean;
}

export type IntegrationPlatform = "MC_PRINT3" | "FOODPANDA" | "UBEREATS" | "LINE_PAY" | "JKO_PAY";

export interface IntegrationSetting {
  platform: IntegrationPlatform;
  enabled: boolean;
  clientId?: string;
  clientSecret?: string;
  chainId?: string;
  storeId?: string;
  webhookSecret?: string;
  printConnectionMode?: "CLOUDPRNT" | "BLUETOOTH_COMPANION";
  bluetoothDeviceName?: string;
  menuSyncEnabled: boolean;
  orderSyncEnabled: boolean;
}

export interface Store {
  id: string;
  name: string;
  timezone: string;
  currency: "TWD";
  cancelPin: string;
  enabledOrderTypes: OrderType[];
  paymentMethods: PaymentOption[];
}

export interface User {
  id: string;
  storeId: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  isActive: boolean;
}

export interface Category {
  id: string;
  storeId: string;
  nameZh: string;
  nameVi?: string;
  nameEn?: string;
  nameJa?: string;
  nameKo?: string;
  nameTh?: string;
  nameMs?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  storeId: string;
  categoryId: string;
  nameZh: string;
  nameVi?: string;
  nameEn?: string;
  nameJa?: string;
  nameKo?: string;
  nameTh?: string;
  nameMs?: string;
  mnemonicCode?: string;
  description?: string;
  price: number;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductNoteOption {
  id: string;
  storeId: string;
  label: string;
  labelVi?: string;
  labelEn?: string;
  labelJa?: string;
  labelKo?: string;
  labelTh?: string;
  labelMs?: string;
  priceDelta?: number;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductNoteGroup {
  id: string;
  storeId: string;
  name: string;
  nameVi?: string;
  nameEn?: string;
  nameJa?: string;
  nameKo?: string;
  nameTh?: string;
  nameMs?: string;
  productIds: string[];
  noteOptionIds: string[];
  selectionMode: "SINGLE" | "MULTIPLE";
  isRequired: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface OrderItem {
  id: string;
  productId: string;
  productNameZhSnapshot: string;
  productNameViSnapshot?: string;
  productNameEnSnapshot?: string;
  baseUnitPrice?: number;
  unitPrice: number;
  noteOptionIds?: string[];
  noteAdjustmentAmount?: number;
  quantity: number;
  subtotal: number;
  note?: string;
}

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  receivedAmount?: number;
  changeAmount?: number;
  referenceNo?: string;
  note?: string;
  createdByUserId?: string;
  createdAt: string;
}

export interface Order {
  id: string;
  storeId: string;
  orderNo: string;
  orderType: OrderType;
  source: OrderSource;
  status: OrderStatus;
  tableNo?: string;
  customerName?: string;
  customerPhone?: string;
  note?: string;
  totalAmount: number;
  discountAmount: number;
  finalAmount: number;
  createdByUserId?: string;
  paidByUserId?: string;
  paidAt?: string;
  requestedPaymentMethod?: PaymentMethod;
  cancelledAt?: string;
  voidedAt?: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  storeId: string;
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  beforeJson?: string;
  afterJson?: string;
  createdAt: string;
}

export interface PrintJob {
  id: string;
  storeId: string;
  orderId: string;
  type: "KITCHEN_TICKET" | "RECEIPT";
  status: "PENDING" | "PRINTED" | "FAILED";
  payload: string;
  createdAt: string;
  printedAt?: string;
  error?: string;
}

export interface AppData {
  catalogVersion?: number;
  organization: Organization;
  branches: Branch[];
  integrations: IntegrationSetting[];
  store: Store;
  users: User[];
  categories: Category[];
  products: Product[];
  productNoteOptions: ProductNoteOption[];
  productNoteGroups: ProductNoteGroup[];
  orders: Order[];
  payments: Payment[];
  printJobs: PrintJob[];
  auditLogs: AuditLog[];
}
