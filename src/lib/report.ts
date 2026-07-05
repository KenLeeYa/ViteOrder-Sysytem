import { inTaipeiBusinessDate } from "./dates";
import type { AppData, Order, PaymentMethod } from "./types";

export interface ProductRank {
  productId?: string;
  productNameZh: string;
  productNameVi?: string;
  productNameEn?: string;
  quantity: number;
  revenue: number;
  rankByQuantity: number;
  rankByRevenue: number;
}

function isRevenueOrder(order: Order) {
  return Boolean(order.paidAt) && !["CANCELLED", "VOIDED"].includes(order.status);
}

function toStart(date: string) {
  return new Date(`${date}T00:00:00+08:00`).getTime();
}

function toEnd(date: string) {
  return new Date(`${date}T23:59:59.999+08:00`).getTime();
}

export function paidOrdersForDate(orders: Order[], date: string) {
  return orders.filter((order) => isRevenueOrder(order) && order.paidAt && inTaipeiBusinessDate(order.paidAt, date));
}

export function paidOrdersForRange(orders: Order[], start: string, end: string) {
  const startTime = toStart(start);
  const endTime = toEnd(end);
  return orders.filter((order) => {
    if (!isRevenueOrder(order) || !order.paidAt) return false;
    const paid = new Date(order.paidAt).getTime();
    return paid >= startTime && paid <= endTime;
  });
}

export function reportableCancelledOrdersForRange(orders: Order[], start: string, end: string) {
  const startTime = toStart(start);
  const endTime = toEnd(end);
  return orders.filter((order) => {
    if (!["CANCELLED", "VOIDED"].includes(order.status)) return false;
    const marker = order.cancelledAt || order.voidedAt || order.updatedAt;
    const time = new Date(marker).getTime();
    return time >= startTime && time <= endTime;
  });
}

export function reportableCancelledOrders(orders: Order[], date: string) {
  return reportableCancelledOrdersForRange(orders, date, date);
}

export function productRanking(orders: Order[]) {
  const byName = new Map<string, ProductRank>();
  for (const order of orders) {
    for (const item of order.items) {
      const key = `${item.productId}|${item.productNameZhSnapshot}|${item.productNameViSnapshot || ""}|${item.productNameEnSnapshot || ""}`;
      const current = byName.get(key) || {
        productId: item.productId,
        productNameZh: item.productNameZhSnapshot,
        productNameVi: item.productNameViSnapshot,
        productNameEn: item.productNameEnSnapshot,
        quantity: 0,
        revenue: 0,
        rankByQuantity: 0,
        rankByRevenue: 0,
      };
      current.quantity += item.quantity;
      current.revenue += item.subtotal;
      byName.set(key, current);
    }
  }
  const rows = [...byName.values()];
  const byQuantity = [...rows].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);
  const byRevenue = [...rows].sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity);
  byQuantity.forEach((row, index) => (row.rankByQuantity = index + 1));
  byRevenue.forEach((row, index) => (row.rankByRevenue = index + 1));
  return rows.sort((a, b) => a.rankByQuantity - b.rankByQuantity);
}

export function productRankingForRange(orders: Order[], start: string, end: string) {
  return productRanking(paidOrdersForRange(orders, start, end));
}

export function productSalesStatistics(data: AppData, start: string, end: string) {
  const paidOrders = paidOrdersForRange(data.orders, start, end);
  const productRows = productRanking(paidOrders).map((row) => {
    const product = data.products.find((candidate) => candidate.id === row.productId || candidate.nameZh === row.productNameZh);
    const category = product ? data.categories.find((candidate) => candidate.id === product.categoryId) : undefined;
    return {
      ...row,
      productId: product?.id,
      categoryId: category?.id || "uncategorized",
      categoryName: category?.nameZh || "未分類",
    };
  });
  const groupMap = new Map<string, { categoryId: string; categoryName: string; quantity: number; revenue: number; productCount: number }>();
  for (const row of productRows) {
    const current = groupMap.get(row.categoryId) || {
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      quantity: 0,
      revenue: 0,
      productCount: 0,
    };
    current.quantity += row.quantity;
    current.revenue += row.revenue;
    current.productCount += 1;
    groupMap.set(row.categoryId, current);
  }
  return {
    paidOrders,
    productRows,
    groupRows: [...groupMap.values()].sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity),
  };
}

export function rangeReport(data: AppData, start: string, end: string) {
  const paidOrders = paidOrdersForRange(data.orders, start, end);
  const cancelledOrders = reportableCancelledOrdersForRange(data.orders, start, end);
  const grossSales = paidOrders.reduce((sum, order) => sum + order.totalAmount, 0);
  const discountAmount = paidOrders.reduce((sum, order) => sum + order.discountAmount, 0);
  const netSales = paidOrders.reduce((sum, order) => sum + order.finalAmount, 0);
  const paymentMap = new Map<PaymentMethod, { method: PaymentMethod; amount: number; count: number }>();

  for (const payment of data.payments) {
    const order = paidOrders.find((candidate) => candidate.id === payment.orderId);
    if (!order) continue;
    const current = paymentMap.get(payment.method) || { method: payment.method, amount: 0, count: 0 };
    current.amount += payment.amount;
    current.count += 1;
    paymentMap.set(payment.method, current);
  }

  return {
    date: start === end ? start : `${start} ~ ${end}`,
    start,
    end,
    grossSales,
    discountAmount,
    netSales,
    paidOrderCount: paidOrders.length,
    averageTicketSize: paidOrders.length ? Math.round(netSales / paidOrders.length) : 0,
    cancelledOrderCount: cancelledOrders.length,
    cancelledAmount: cancelledOrders.reduce((sum, order) => sum + order.finalAmount, 0),
    paymentBreakdown: [...paymentMap.values()].sort((a, b) => b.amount - a.amount),
    topProducts: productRanking(paidOrders).slice(0, 10),
    paidOrders,
    cancelledOrders,
  };
}

export function dailyReport(data: AppData, date: string) {
  return rangeReport(data, date, date);
}
