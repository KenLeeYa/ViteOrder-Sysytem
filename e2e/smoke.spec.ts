import { expect, test } from "@playwright/test";

test("app loads and reaches login or POS without fatal errors", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("domcontentloaded");

  await expect(page.locator("#root")).toBeVisible();

  const path = new URL(page.url()).pathname;
  if (path === "/") {
    await page.goto("/pos");
  }

  await expect(page.locator("body")).not.toContainText(/fatal error|uncaught|stack trace/i);
  await expect(page.locator("body")).toContainText(/VietOrder|登入|POS|點餐|訂單/i);
});
