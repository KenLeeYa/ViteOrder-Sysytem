import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isIosSafariLike, shouldShowInstallPrompt } from "../lib/pwa";

const publicPath = (...segments: string[]) => join(process.cwd(), "public", ...segments);

describe("PWA assets", () => {
  it("ships an installable web app manifest with png and maskable icons", () => {
    const manifest = JSON.parse(readFileSync(publicPath("manifest.webmanifest"), "utf8"));

    expect(manifest.name).toBe("VietOrder POS");
    expect(manifest.short_name).toBe("VietOrder");
    expect(manifest.start_url).toBe("/pos");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBe("#111827");
    expect(manifest.background_color).toBe("#ffffff");
    expect(manifest.orientation).toBe("portrait-primary");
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
    expect(serviceWorker).toContain("/pos");
    expect(serviceWorker).toContain("event.request.mode === \"navigate\"");
    expect(serviceWorker).toContain("caches.match(\"/offline.html\")");
    expect(offlinePage).toContain("目前無法連線");
  });

  it("keeps install prompt visibility logic predictable", () => {
    expect(shouldShowInstallPrompt({ dismissed: false, standalone: false, mobileLike: true })).toBe(true);
    expect(shouldShowInstallPrompt({ dismissed: true, standalone: false, mobileLike: true })).toBe(false);
    expect(shouldShowInstallPrompt({ dismissed: false, standalone: true, mobileLike: true })).toBe(false);
    expect(shouldShowInstallPrompt({ dismissed: false, standalone: false, mobileLike: false })).toBe(false);
    expect(isIosSafariLike("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1")).toBe(true);
    expect(isIosSafariLike("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) CriOS/120 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});
