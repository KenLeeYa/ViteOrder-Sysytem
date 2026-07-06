import { expect, test } from "@playwright/test";

const routes = [
  "/",
  "/login",
  "/menu",
  "/pos",
  "/orders",
  "/kitchen",
  "/dashboard",
  "/reports/daily",
  "/reports/products",
  "/admin/products",
  "/admin/categories",
  "/admin/product-notes",
  "/admin/settings",
];

test.describe("route availability and guards", () => {
  for (const route of routes) {
    test(`${route} loads or is guarded`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded", timeout: 30_000 });

      await expect(page.locator("#root")).toHaveCount(1);
      await expect(page.locator("body")).not.toContainText(/fatal error|uncaught|stack trace/i);

      const path = new URL(page.url()).pathname;
      const loginVisible = await page.getByRole("button", { name: /登入|login/i }).isVisible().catch(() => false);
      const appTextVisible = await page.locator("body").filter({ hasText: /VietOrder|點餐|訂單|廚房|報表|商品|設定|語言/i }).isVisible();

      expect(path === route || path === "/login" || loginVisible || appTextVisible).toBeTruthy();
    });
  }
});
