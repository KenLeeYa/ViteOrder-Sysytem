import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const publicPath = (...segments: string[]) => join(process.cwd(), "public", ...segments);

describe("PWA assets", () => {
  it("ships an installable web app manifest with png and maskable icons", () => {
    const manifest = JSON.parse(readFileSync(publicPath("manifest.webmanifest"), "utf8"));

    expect(manifest.name).toBe("VietOrder Web POS");
    expect(manifest.short_name).toBe("VietOrder");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons).toEqual(expect.arrayContaining([
      expect.objectContaining({ src: "/app-icon-192.png", sizes: "192x192", type: "image/png" }),
      expect.objectContaining({ src: "/app-icon-512.png", sizes: "512x512", type: "image/png" }),
      expect.objectContaining({ src: "/app-icon-maskable-512.png", purpose: "maskable" }),
    ]));
  });

  it("caches the app shell and uses a dedicated offline fallback", () => {
    const serviceWorker = readFileSync(publicPath("sw.js"), "utf8");
    const offlinePage = readFileSync(publicPath("offline.html"), "utf8");

    expect(serviceWorker).toContain("/offline.html");
    expect(serviceWorker).toContain("event.request.mode === \"navigate\"");
    expect(serviceWorker).toContain("caches.match(\"/offline.html\")");
    expect(offlinePage).toContain("目前無法連線");
  });
});
