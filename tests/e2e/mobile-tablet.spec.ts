import { expect, test } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSeedData } from "../../src/lib/seed";

async function loginAsOwner(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "登入" }).click();
  await expect(page).toHaveURL(/\/pos$/);
  await expect(page.locator(".product-card").first()).toBeVisible();
}

test.describe("mobile and tablet core flows", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.evaluate(() => localStorage.clear());
  });

  test("staff POS order, checkout, kitchen completion, reports, and admin notes work", async ({ page }) => {
    await loginAsOwner(page);

    await page.locator(".product-card").first().click();
    await expect(page.locator(".cart-line")).toHaveCount(1);
    await page.locator(".cart-line .quick-notes button").first().click();
    await page.locator(".cart-panel .primary-button").click();
    await expect(page).toHaveURL(/\/orders\/order-/);

    await expect(page.locator(".checkout-box")).toBeVisible();
    await page.getByRole("button", { name: "9折" }).click();
    await page.locator(".checkout-box .primary-button").click();
    await expect(page).toHaveURL(/\/orders$/);
    await expect(page.locator(".order-card").first()).toContainText("已結帳");

    await page.goto("/kitchen");
    await expect(page.locator(".kitchen-ticket").first()).toBeVisible();
    await page.getByRole("button", { name: "開始製作" }).first().click();
    await expect(page.locator(".kitchen-column").nth(1).locator(".kitchen-ticket").first()).toBeVisible();
    await page.getByRole("button", { name: "標記可取餐" }).first().click();
    await expect(page.locator(".kitchen-column").nth(2).locator(".kitchen-ticket").first()).toBeVisible();
    await page.getByRole("button", { name: "完成" }).first().click();
    await expect(page.locator(".kitchen-column").nth(2).locator(".kitchen-ticket")).toHaveCount(0);

    await page.goto("/dashboard");
    await expect(page.locator(".metric-card")).toHaveCount(6);
    await expect(page.locator(".metric-card").nth(2)).toContainText(/\$\d+/);

    await page.goto("/reports/daily");
    await expect(page.locator(".data-table").first()).toBeVisible();

    await page.goto("/admin/product-notes");
    await expect(page.getByRole("heading", { name: "新增單一註記", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "新增註記群組", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "註記群組結構", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "登出" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("public QR menu submits an unpaid kitchen order", async ({ page }) => {
    await page.goto("/menu");
    await page.locator(".menu-item").first().click();
    await expect(page.locator(".public-cart .cart-line")).toHaveCount(1);
    await page.locator(".public-cart .quick-notes button").first().click();
    await page.locator(".public-cart .primary-button").click();
    await expect(page.locator(".success-banner")).toContainText("訂單已送出");
  });

  test("PWA assets are reachable and staff routes use mobile navigation", async ({ page }) => {
    const manifestResponse = await page.request.get("/manifest.webmanifest");
    expect(manifestResponse.ok()).toBe(true);
    const manifest = await manifestResponse.json();
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.some((icon: { src?: string; purpose?: string }) => icon.src === "/app-icon-maskable-512.png" && icon.purpose === "maskable")).toBe(true);

    const offlineResponse = await page.request.get("/offline.html");
    expect(offlineResponse.ok()).toBe(true);
    expect(await offlineResponse.text()).toContain("目前無法連線");

    await loginAsOwner(page);
    await expect(page.locator(".bottom-nav")).toBeVisible();
    await page.locator(".bottom-nav").getByRole("link").nth(1).click();
    await expect(page).toHaveURL(/\/orders$/);
    await page.locator(".bottom-nav").getByRole("link").nth(2).click();
    await expect(page).toHaveURL(/\/kitchen$/);
    await page.locator(".bottom-nav").getByRole("link").nth(3).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("public QR menu cards stay compact and online payment writes back", async ({ page }) => {
    await page.goto("/menu/store-vietorder-demo");
    await expect(page.locator(".menu-item").first()).toBeVisible();
    await expect(page.locator(".flag-language-switch button")).toHaveCount(7);
    const tabCount = await page.locator(".tabs button").count();
    for (let tabIndex = 0; tabIndex < tabCount; tabIndex += 1) {
      await page.locator(".tabs button").nth(tabIndex).click();
      await expect(page.locator(".menu-item").first()).toBeVisible();
      await page.waitForFunction(() => Array.from(document.querySelectorAll(".menu-item img"))
        .every((image) => {
          const img = image as HTMLImageElement;
          return img.complete && img.naturalWidth > 0;
        }));
      const brokenImages = await page.locator(".menu-item img").evaluateAll((images) => images
        .map((image) => {
          const img = image as HTMLImageElement;
          return { src: img.currentSrc || img.src, ok: img.complete && img.naturalWidth > 0 };
        })
        .filter((image) => !image.ok));
      expect(brokenImages).toEqual([]);
    }
    await page.locator(".tabs button").nth(1).click();
    const cardMetrics = await page.locator(".menu-item").evaluateAll((items) => items.slice(0, 4).map((item) => {
      const rect = item.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    }));
    expect(Math.max(...cardMetrics.map((item) => item.width))).toBeLessThan(360);
    expect(new Set(cardMetrics.map((item) => Math.round(item.height))).size).toBeLessThanOrEqual(1);

    for (const languageIndex of [1, 3, 6]) {
      await page.locator(".flag-language-switch button").nth(languageIndex).click();
      const overflowing = await page.locator(".menu-item").evaluateAll((items) => items.slice(0, 4).flatMap((item) => {
        const card = item.getBoundingClientRect();
        return Array.from(item.querySelectorAll("img, strong, span, em"))
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.left < card.left - 1 || rect.right > card.right + 1 || rect.top < card.top - 1 || rect.bottom > card.bottom + 1;
          })
          .map((element) => element.textContent || element.tagName);
      }));
      expect(overflowing).toEqual([]);
    }
    await page.locator(".flag-language-switch button").first().click();

    await page.locator(".menu-item").first().click();
    await page.locator(".public-cart .quick-notes button").first().click();
    await page.locator(".public-cart .primary-button").click();
    await expect(page.locator(".success-banner")).toContainText("訂單已送出");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "LINE Pay" }).click();
    await expect(page.locator(".paid-hint")).toContainText("付款完成");
  });

  test("public QR cash payment remains pending for staff checkout", async ({ page }) => {
    await page.goto("/menu/store-vietorder-demo");
    await page.locator(".menu-item").first().click();
    await page.locator(".public-cart .quick-notes button").first().click();
    await page.locator(".public-cart .primary-button").click();
    await expect(page.locator(".success-banner")).toContainText("訂單已送出");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "現金" }).click();
    await expect(page.locator(".cash-hint")).toContainText("店員確認結帳");

    await page.goto("/login");
    await page.getByRole("button", { name: "登入" }).click();
    await page.goto("/orders");
    await expect(page.locator(".order-card").first()).toContainText("客戶選擇付款：現金");
    await expect(page.locator(".order-card").first()).toContainText("未結帳");
  });

  test("catalog upgrade repairs stale local data", async ({ page }) => {
    const staleData = createSeedData();
    staleData.catalogVersion = 3;
    staleData.integrations = [];
    staleData.productNoteOptions = [];
    staleData.productNoteGroups = [];
    staleData.products = staleData.products.map((product) => ({ ...product, imageUrl: "" }));
    staleData.store.paymentMethods = [{ id: "CASH", label: "現金", isActive: true }];

    await page.goto("/login");
    await page.evaluate((data) => {
      localStorage.setItem("vietorder-data-v1", JSON.stringify(data));
      localStorage.removeItem("vietorder-session");
    }, staleData);
    await page.reload();
    await page.getByRole("button", { name: "登入" }).click();

    await page.goto("/admin/product-notes");
    await expect(page.getByText("河粉湯頭")).toBeVisible();
    await expect(page.getByText("加麵").first()).toBeVisible();

    await page.goto("/admin/products");
    await expect(page.locator(".product-admin-row img").first()).toBeVisible();

    await page.goto("/admin/settings");
    await expect(page.getByRole("heading", { name: "結帳模組" })).toBeVisible();
    await expect(page.getByRole("button", { name: /LINE Pay/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /街口支付/ })).toBeVisible();
  });

  test("product admin list stays readable and product report can export", async ({ page }) => {
    await loginAsOwner(page);

    await page.goto("/admin/products");
    await expect(page.locator(".product-admin-row").first()).toBeVisible();
    const productNameWidth = await page.locator(".product-admin-row .row-main span").first().evaluate((element) => element.getBoundingClientRect().width);
    expect(productNameWidth).toBeGreaterThan(120);

    await page.goto("/reports/products");
    await expect(page.getByRole("button", { name: "CSV" })).toBeVisible();
  });

  test("branch login keeps orders isolated", async ({ page }) => {
    await page.goto("/login");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByLabel("門市").selectOption("store-vietorder-branch-1");
    await page.getByRole("button", { name: "登入" }).click();
    await page.locator(".product-card").first().click();
    await page.locator(".cart-line .quick-notes button").first().click();
    await page.locator(".cart-panel .primary-button").click();
    await expect(page).toHaveURL(/\/orders\/order-/);

    await page.goto("/login");
    await page.getByRole("button", { name: "登出" }).click();
    await page.getByLabel("門市").selectOption("store-vietorder-demo");
    await page.getByRole("button", { name: "登入" }).click();
    await page.goto("/orders");
    await expect(page.locator(".order-card")).toHaveCount(0);
  });

  test("default login accounts are named by headquarters and branch", async ({ page }) => {
    await page.goto("/login");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const branchSelect = page.locator("select").first();
    const accountSelect = page.locator("select").nth(1);

    await expect(accountSelect).toContainText("總部 店主");
    await expect(accountSelect).toContainText("hq-owner@vietorder.local");

    await branchSelect.selectOption("store-vietorder-branch-1");
    await expect(accountSelect).toContainText("分店一 店主");
    await expect(accountSelect).toContainText("br01-owner@vietorder.local");
    await expect(accountSelect).not.toContainText("hq-owner@vietorder.local");
  });

  test("pending order cancellation does not require PIN", async ({ page }) => {
    await loginAsOwner(page);
    await page.locator(".product-card").first().click();
    await page.locator(".cart-line .quick-notes button").first().click();
    await page.locator(".cart-panel .primary-button").click();
    await expect(page).toHaveURL(/\/orders\/order-/);
    await page.goto("/orders");

    let dialogCount = 0;
    page.on("dialog", async (dialog) => {
      dialogCount += 1;
      await dialog.dismiss();
    });
    await page.locator(".order-card .small-button.danger").first().click();
    await expect(page.locator(".status-pill").first()).toContainText("已取消");
    expect(dialogCount).toBe(0);
  });

  test("headquarters controls branch setup and branch owners do not", async ({ page }) => {
    await page.goto("/login");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByRole("button", { name: "登入" }).click();
    await page.goto("/admin/settings");
    await expect(page.getByRole("heading", { name: "總部 / 分店" })).toBeVisible();
    await expect(page.getByTestId("headquarters-branch-panel")).toBeVisible();
    await expect(page.getByTestId("reset-store-button")).toBeVisible();
    await expect(page.getByTestId("settings-scope-notice")).toContainText("總部 OWNER");

    await page.goto("/login");
    await page.getByRole("button", { name: "登出" }).click();
    await page.getByLabel("門市").selectOption("store-vietorder-branch-1");
    await page.getByRole("button", { name: "登入" }).click();
    await page.goto("/admin/settings");
    await expect(page.getByRole("heading", { name: "總部 / 分店" })).toHaveCount(0);
    await expect(page.getByTestId("headquarters-branch-panel")).toHaveCount(0);
    await expect(page.getByTestId("reset-store-button")).toHaveCount(0);
    await expect(page.getByTestId("settings-scope-notice")).toContainText("分店 OWNER");
    await expect(page.getByRole("heading", { name: "結帳模組" })).toBeVisible();
  });

  test("branch owner cannot see headquarters identity or aggregate reports", async ({ page }) => {
    await page.goto("/login");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator("select").first().selectOption("store-vietorder-branch-1");
    await page.locator("form .primary-button").click();

    await page.goto("/admin/settings");
    await expect(page.getByText("VietOrder 總部")).toHaveCount(0);
    await expect(page.getByText("VietOrder 越式小館")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "VietOrder 分店一" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "分店設定" })).toBeVisible();
    await expect(page.getByText("總部設定")).toHaveCount(0);
    await expect(page.getByTestId("headquarters-branch-panel")).toHaveCount(0);
    await expect(page.getByTestId("reset-store-button")).toHaveCount(0);

    await page.goto("/reports/daily");
    await expect(page).toHaveURL(/\/pos$/);

    await page.goto("/reports/products");
    await expect(page).toHaveURL(/\/pos$/);
  });

  test("headquarters reports show branch selector and note product mapping is grouped", async ({ page }) => {
    await loginAsOwner(page);
    await page.goto("/reports/daily");
    await expect(page.getByRole("combobox").first()).toContainText("全部分店");
    await expect(page.getByRole("heading", { name: "分店營收統計" })).toBeVisible();

    await page.goto("/reports/products");
    await expect(page.getByRole("heading", { name: "分店銷售統計" })).toBeVisible();

    await page.goto("/admin/product-notes");
    await expect(page.locator(".grouped-selector details").first()).toBeVisible();
  });

  test("note group options can be clicked to edit and CSV import can omit ids", async ({ page }) => {
    await loginAsOwner(page);
    await page.goto("/admin/product-notes");

    await page.locator(".note-edit-link").first().click();
    await expect(page.getByRole("heading", { name: "編輯單一註記" })).toBeVisible();

    const noteCsv = join(tmpdir(), `vietorder-note-no-id-${Date.now()}.csv`);
    const groupCsv = join(tmpdir(), `vietorder-note-group-no-id-${Date.now()}.csv`);
    writeFileSync(noteCsv, "\ufefflabel,price_delta\n測試註記無ID,12\n", "utf8");
    writeFileSync(groupCsv, "\ufeffname,product_names,note_labels\n測試群組無ID,牛肉湯河粉,測試註記無ID\n", "utf8");

    await page.getByTestId("note-import-input").setInputFiles(noteCsv);
    await expect(page.getByText("測試註記無ID").first()).toBeVisible();
    await page.getByTestId("note-group-import-input").setInputFiles(groupCsv);
    await expect(page.getByText("測試群組無ID").first()).toBeVisible();
  });

  test("note options and groups can be deleted", async ({ page }) => {
    await loginAsOwner(page);
    await page.goto("/admin/product-notes");

    const deleteNoteCsv = join(tmpdir(), `vietorder-note-delete-${Date.now()}.csv`);
    const deleteGroupCsv = join(tmpdir(), `vietorder-note-group-delete-${Date.now()}.csv`);
    writeFileSync(deleteNoteCsv, "\ufefflabel,price_delta\nE2E Delete Note,1\n", "utf8");
    writeFileSync(deleteGroupCsv, "\ufeffname,product_ids,note_labels\nE2E Delete Group,prod-beef-pho,E2E Delete Note\n", "utf8");
    await page.getByTestId("note-import-input").setInputFiles(deleteNoteCsv);
    await page.getByTestId("note-group-import-input").setInputFiles(deleteGroupCsv);
    await expect(page.getByText("E2E Delete Group").first()).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept());
    await page.locator(".note-tree-group").filter({ hasText: "E2E Delete Group" }).getByTitle("刪除群組").click();
    await expect(page.getByText("E2E Delete Group")).toHaveCount(0);
    await expect(page.getByText("E2E Delete Note").first()).toBeVisible();

    await page.locator(".note-option-choice").filter({ hasText: "E2E Delete Note" }).locator(".note-edit-link").click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByTestId("delete-note-option-button").click();
    await expect(page.getByText("E2E Delete Note")).toHaveCount(0);
  });

  test("branch owner and manager cannot access headquarters reports", async ({ page }) => {
    await page.goto("/login");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator("select").first().selectOption("store-vietorder-branch-1");
    await page.locator("select").nth(1).selectOption("br01-owner@vietorder.local");
    await page.getByRole("button", { name: "登入" }).click();

    await expect(page.getByRole("link", { name: /日報/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /銷售統計/ })).toHaveCount(0);
    await expect(page.getByText("總部設定")).toHaveCount(0);
    await page.goto("/reports/daily");
    await expect(page).toHaveURL(/\/pos$/);
    await page.goto("/reports/products");
    await expect(page).toHaveURL(/\/pos$/);

    await page.goto("/login");
    await page.getByRole("button", { name: "登出" }).click();
    await page.locator("select").first().selectOption("store-vietorder-branch-1");
    await page.locator("select").nth(1).selectOption("br01-manager@vietorder.local");
    await page.getByRole("button", { name: "登入" }).click();

    await expect(page.getByRole("link", { name: /日報/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /銷售統計/ })).toHaveCount(0);
    await expect(page.getByText("總部設定")).toHaveCount(0);
    await page.goto("/reports/daily");
    await expect(page).toHaveURL(/\/pos$/);
    await page.goto("/reports/products");
    await expect(page).toHaveURL(/\/pos$/);
  });
});
