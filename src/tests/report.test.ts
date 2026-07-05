import { describe, expect, it } from "vitest";
import { buildDailyReportCsv, buildProductSalesCsv } from "../lib/csv";
import { dailyReport } from "../lib/report";
import { createSeedData } from "../lib/seed";
import type { Order, Payment } from "../lib/types";

function paidOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "order-1",
    storeId: "store-vietorder-demo",
    orderNo: "20260704-0001",
    orderType: "TAKEOUT",
    source: "STAFF",
    status: "PAID",
    totalAmount: 420,
    discountAmount: 20,
    finalAmount: 400,
    paidAt: "2026-07-04T04:00:00.000Z",
    items: [
      {
        id: "item-1",
        productId: "prod-beef-pho",
        productNameZhSnapshot: "牛肉河粉",
        productNameViSnapshot: "Pho bo",
        productNameEnSnapshot: "Beef Pho",
        unitPrice: 150,
        quantity: 2,
        subtotal: 300,
      },
      {
        id: "item-2",
        productId: "prod-spring-roll",
        productNameZhSnapshot: "鮮蝦生春捲",
        productNameViSnapshot: "Goi cuon",
        productNameEnSnapshot: "Fresh Spring Rolls",
        unitPrice: 120,
        quantity: 1,
        subtotal: 120,
      },
    ],
    createdAt: "2026-07-04T03:50:00.000Z",
    updatedAt: "2026-07-04T04:00:00.000Z",
    ...overrides,
  };
}

describe("daily report", () => {
  it("counts paid orders and excludes pending orders from net sales", () => {
    const data = createSeedData();
    data.orders = [
      paidOrder(),
      paidOrder({ id: "order-2", orderNo: "20260704-0002", status: "PENDING", paidAt: undefined }),
    ];
    data.payments = [
      {
        id: "payment-1",
        orderId: "order-1",
        method: "CASH",
        amount: 400,
        receivedAmount: 500,
        changeAmount: 100,
        createdAt: "2026-07-04T04:00:00.000Z",
      } satisfies Payment,
    ];

    const report = dailyReport(data, "2026-07-04");

    expect(report.grossSales).toBe(420);
    expect(report.discountAmount).toBe(20);
    expect(report.netSales).toBe(400);
    expect(report.paidOrderCount).toBe(1);
    expect(report.paymentBreakdown[0]).toMatchObject({ method: "CASH", amount: 400, count: 1 });
  });

  it("uses order item snapshots for product ranking", () => {
    const data = createSeedData();
    data.orders = [paidOrder()];

    const report = dailyReport(data, "2026-07-04");

    expect(report.topProducts[0]).toMatchObject({ productNameZh: "牛肉河粉", quantity: 2, revenue: 300 });
    expect(report.topProducts[1]).toMatchObject({ productNameZh: "鮮蝦生春捲", quantity: 1, revenue: 120 });
  });

  it("exports UTF-8 BOM CSV for Excel", () => {
    const data = createSeedData();
    data.orders = [paidOrder()];
    const csv = buildDailyReportCsv(data, "2026-07-04");
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("summary,net_sales,400");
  });

  it("exports product sales statistics for the selected range", () => {
    const data = createSeedData();
    data.orders = [paidOrder()];
    const csv = buildProductSalesCsv(data, "2026-07-04");

    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("category_group");
    expect(csv).toContain("product,1,1,prod-beef-pho");
    expect(csv).toContain("牛肉河粉");
  });
});
