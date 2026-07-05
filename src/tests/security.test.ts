import { describe, expect, it } from "vitest";
import { toCsv } from "../lib/catalogCsv";
import { buildDailyReportCsv } from "../lib/csv";
import { isSafeImageUrl, normalizeSafeImageUrl } from "../lib/security";
import { createSeedData } from "../lib/seed";

describe("security helpers", () => {
  it("blocks unsafe product image URL schemes", () => {
    expect(isSafeImageUrl("https://example.com/menu.png")).toBe(true);
    expect(isSafeImageUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(true);
    expect(isSafeImageUrl("javascript:alert(1)")).toBe(false);
    expect(normalizeSafeImageUrl("javascript:alert(1)")).toBe("");
  });

  it("neutralizes CSV formula injection in catalog exports", () => {
    expect(toCsv([{ name: "=cmd|'/C calc'!A0" }])).toContain("'=cmd");
  });

  it("neutralizes CSV formula injection in report exports", () => {
    const data = createSeedData();
    data.orders.push({
      id: "order-csv-injection",
      storeId: data.store.id,
      orderNo: "20260705-0001",
      orderType: "TAKEOUT",
      source: "STAFF",
      status: "COMPLETED",
      totalAmount: 100,
      discountAmount: 0,
      finalAmount: 100,
      note: "=IMPORTXML(\"https://example.com\")",
      items: [],
      paidAt: "2026-07-05T08:00:00.000Z",
      createdAt: "2026-07-05T08:00:00.000Z",
      updatedAt: "2026-07-05T08:00:00.000Z",
    });
    data.payments.push({
      id: "payment-csv-injection",
      orderId: "order-csv-injection",
      method: "CASH",
      amount: 100,
      createdAt: "2026-07-05T08:00:00.000Z",
    });

    const csv = buildDailyReportCsv(data, "2026-07-05");
    expect(csv).toContain("'=IMPORTXML");
  });
});
