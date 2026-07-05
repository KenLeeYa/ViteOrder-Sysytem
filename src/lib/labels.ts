import type { OrderStatus, OrderType, PaymentMethod, Role } from "./types";

export const roleLabel: Record<Role, string> = {
  OWNER: "店主",
  MANAGER: "店長",
  STAFF: "員工",
  KITCHEN: "廚房",
};

export const orderTypeLabel: Record<OrderType, string> = {
  DINE_IN: "內用",
  TAKEOUT: "外帶",
  DELIVERY: "外送",
};

export const statusLabel: Record<OrderStatus, string> = {
  DRAFT: "草稿",
  PENDING: "待處理",
  PREPARING: "製作中",
  READY: "可取餐",
  PAID: "已結帳",
  COMPLETED: "已完成",
  CANCELLED: "已取消",
  VOIDED: "已作廢",
};

export const paymentLabel: Record<PaymentMethod, string> = {
  CASH: "現金",
  LINE_PAY: "LINE Pay",
  JKO_PAY: "街口支付",
  FOODPANDA: "熊貓",
  UBEREATS: "UB",
};

export const paymentMethods = Object.keys(paymentLabel) as PaymentMethod[];
