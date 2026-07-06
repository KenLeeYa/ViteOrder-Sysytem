import { expect, test } from "@playwright/test";

test("PWA manifest and offline assets are discoverable when implemented", async ({ page, request }) => {
  await page.goto("/");

  const manifestHref = await page.locator("link[rel='manifest']").first().getAttribute("href").catch(() => null);
  test.info().annotations.push({ type: "manifest", description: manifestHref || "not implemented" });

  if (manifestHref) {
    const response = await request.get(new URL(manifestHref, page.url()).pathname);
    expect(response.status()).toBe(200);
    const manifest = await response.json();
    expect(manifest.name || manifest.short_name).toBeTruthy();
    expect(manifest.icons?.length || 0).toBeGreaterThan(0);
  }

  const offlineResponse = await request.get("/offline.html");
  if (offlineResponse.status() === 200) {
    await expect.poll(async () => (await offlineResponse.text()).length).toBeGreaterThan(100);
  } else {
    test.info().annotations.push({ type: "offline", description: "offline.html is not implemented yet" });
    expect([404, 500]).toContain(offlineResponse.status());
  }
});
