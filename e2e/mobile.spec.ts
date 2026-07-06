import { expect, test } from "@playwright/test";

test.describe("mobile viewport", () => {
  test("mobile route is usable without horizontal layout overflow", async ({ page }) => {
    test.skip(test.info().project.name !== "mobile-chrome", "mobile layout check runs on the mobile-chrome project");

    await page.goto("/pos");
    await page.waitForLoadState("domcontentloaded");

    await expect(page.locator("#root")).toHaveCount(1);

    const loginVisible = await page.getByRole("button", { name: /登入|login/i }).isVisible().catch(() => false);
    if (loginVisible) {
      await expect(page.getByRole("button", { name: /登入|login/i })).toBeVisible();
    } else {
      await expect(page.locator("body")).toContainText(/點餐|POS|訂單|VietOrder/i);
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);

    const bottomNav = page.locator(".bottom-nav, nav[aria-label='Mobile staff navigation']");
    if (await bottomNav.count()) {
      const isVisible = await bottomNav.first().isVisible().catch(() => false);
      test.info().annotations.push({
        type: "mobile-navigation",
        description: isVisible ? "visible" : "present but hidden for current auth state",
      });
    }
  });
});
