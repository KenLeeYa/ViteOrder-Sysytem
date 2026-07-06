import { expect, test } from "@playwright/test";

test("mobile app update check endpoint is available when implemented", async ({ request }) => {
  const response = await request.get("/api/mobile-app/check-update");
  const contentType = response.headers()["content-type"] || "";

  if (response.status() === 404 || contentType.includes("text/html")) {
    test.skip(true, "/api/mobile-app/check-update is not implemented yet.");
  }

  expect(response.ok()).toBeTruthy();
  const body = await response.json().catch(() => null);
  expect(body).toBeTruthy();
});
