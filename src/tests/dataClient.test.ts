import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiDataClient } from "../lib/apiDataClient";
import { DataClientError } from "../lib/dataClient";
import { localDataClient } from "../lib/localDataClient";
import { createSeedData, DEFAULT_PASSWORD } from "../lib/seed";

function installLocalStorage() {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, String(value)),
    removeItem: (key: string) => values.delete(key),
    clear: () => values.clear(),
  });
}

describe("localDataClient", () => {
  beforeEach(() => installLocalStorage());
  afterEach(() => vi.unstubAllGlobals());

  it("preserves local login, product reads, order creation, checkout, and report export", async () => {
    const data = createSeedData();
    const user = await localDataClient.login({ email: "hq-owner@vietorder.local", password: DEFAULT_PASSWORD, branchId: data.store.id, data });

    expect(user?.role).toBe("OWNER");
    expect(localDataClient.getSession(data.store.id)).toBe(user?.id);
    await expect(localDataClient.listProducts({ data })).resolves.toHaveLength(data.products.length);

    const product = data.products[0];
    const order = await localDataClient.createOrder({
      orderType: "TAKEOUT",
      source: "STAFF",
      items: [{ productId: product.id, quantity: 2 }],
    }, { data, currentUser: user });
    expect(order.totalAmount).toBe(product.price * 2);
    expect(data.orders[0].id).toBe(order.id);

    const paid = await localDataClient.checkoutOrder(order.id, { discountAmount: 10, paymentMethod: "CASH", receivedAmount: order.totalAmount }, { data, currentUser: user });
    expect(paid.paidAt).toBeTruthy();
    expect(data.payments).toHaveLength(1);

    const csv = await localDataClient.exportDailyReportCsv({ start: paid.paidAt!.slice(0, 10) }, { data });
    expect(csv).toContain("summary");
  });

  it("creates and deletes catalog records through the abstraction", async () => {
    const data = createSeedData();
    const category = await localDataClient.createCategory({ nameZh: "測試分類" }, { data });
    const product = await localDataClient.createProduct({ categoryId: category.id, nameZh: "測試商品", price: 123 }, { data });

    expect(data.categories.some((item) => item.id === category.id)).toBe(true);
    expect(data.products.some((item) => item.id === product.id)).toBe(true);

    await localDataClient.deleteProduct(product.id, { data });
    await localDataClient.deleteCategory(category.id, { data });
    expect(data.products.some((item) => item.id === product.id)).toBe(false);
    expect(data.categories.some((item) => item.id === category.id)).toBe(false);
  });

  it("keeps generated branch demo accounts scoped by branch code", () => {
    const branch = createSeedData().branches.find((candidate) => candidate.code === "BR01")!;
    const data = localDataClient.loadData(branch.id, createSeedData().branches);

    expect(data.store.id).toBe(branch.id);
    expect(data.users.some((user) => user.email === "br01-owner@vietorder.local")).toBe(true);
    expect(data.users.some((user) => user.email === "hq-owner@vietorder.local")).toBe(false);
  });
});

describe("apiDataClient", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("normalizes validation responses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "invalid" }), {
      status: 422,
      headers: { "Content-Type": "application/json" },
    })));

    await expect(apiDataClient.listProducts()).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 422,
    });
  });

  it("normalizes network failures", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("down");
    }));

    await expect(apiDataClient.listOrders()).rejects.toBeInstanceOf(DataClientError);
    await expect(apiDataClient.listOrders()).rejects.toMatchObject({ code: "API_UNAVAILABLE" });
  });
});
