import type { AppData } from "./types";
import { productSalesStatistics, rangeReport } from "./report";
import { neutralizeCsvFormula } from "./security";

function cell(value: unknown) {
  const raw = neutralizeCsvFormula(String(value ?? ""));
  return /[",\n]/.test(raw) ? `"${raw.replaceAll('"', '""')}"` : raw;
}

export function buildDailyReportCsv(data: AppData, start: string, end = start) {
  const report = rangeReport(data, start, end);
  const rows: unknown[][] = [
    ["section", "key", "value"],
    ["summary", "date", report.date],
    ["summary", "gross_sales", report.grossSales],
    ["summary", "discount_amount", report.discountAmount],
    ["summary", "net_sales", report.netSales],
    ["summary", "paid_order_count", report.paidOrderCount],
    ["summary", "average_ticket_size", report.averageTicketSize],
    ["summary", "cancelled_order_count", report.cancelledOrderCount],
    ["summary", "cancelled_amount", report.cancelledAmount],
    [],
    ["payment_method", "amount", "count"],
    ...report.paymentBreakdown.map((payment) => [payment.method, payment.amount, payment.count]),
    [],
    ["product_name_zh", "product_name_vi", "product_name_en", "quantity", "revenue", "rank_by_quantity", "rank_by_revenue"],
    ...report.topProducts.map((product) => [
      product.productNameZh,
      product.productNameVi,
      product.productNameEn,
      product.quantity,
      product.revenue,
      product.rankByQuantity,
      product.rankByRevenue,
    ]),
    [],
    ["order_no", "paid_at", "order_type", "source", "status", "total_amount", "discount_amount", "final_amount", "payment_method", "note"],
    ...report.paidOrders.map((order) => {
      const payment = data.payments.find((candidate) => candidate.orderId === order.id);
      return [order.orderNo, order.paidAt, order.orderType, order.source, order.status, order.totalAmount, order.discountAmount, order.finalAmount, payment?.method || "", order.note || ""];
    }),
  ];
  return `\ufeff${rows.map((row) => row.map(cell).join(",")).join("\n")}`;
}

export function buildProductSalesCsv(data: AppData, start: string, end = start) {
  const stats = productSalesStatistics(data, start, end);
  const rangeLabel = start === end ? start : `${start} ~ ${end}`;
  const rows: unknown[][] = [
    ["section", "key", "value"],
    ["summary", "range", rangeLabel],
    ["summary", "paid_order_count", stats.paidOrders.length],
    [],
    ["category_group", "category_id", "category_name", "product_count", "quantity", "revenue"],
    ...stats.groupRows.map((group) => ["category_group", group.categoryId, group.categoryName, group.productCount, group.quantity, group.revenue]),
    [],
    ["product", "rank_by_quantity", "rank_by_revenue", "product_id", "product_name_zh", "product_name_vi", "product_name_en", "category_name", "quantity", "revenue"],
    ...stats.productRows.map((product) => [
      "product",
      product.rankByQuantity,
      product.rankByRevenue,
      product.productId || "",
      product.productNameZh,
      product.productNameVi || "",
      product.productNameEn || "",
      product.categoryName,
      product.quantity,
      product.revenue,
    ]),
  ];
  return `\ufeff${rows.map((row) => row.map(cell).join(",")).join("\n")}`;
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
