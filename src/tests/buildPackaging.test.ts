import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const rootPath = (...segments: string[]) => join(process.cwd(), ...segments);

describe("build and mobile packaging configuration", () => {
  it("keeps the expected build, verification, LAN, and Capacitor scripts", () => {
    const packageJson = JSON.parse(readFileSync(rootPath("package.json"), "utf8"));

    expect(packageJson.scripts).toMatchObject({
      dev: "vite --host 127.0.0.1",
      "dev:lan": "vite --host 0.0.0.0 --port 5175",
      typecheck: "tsc -b --noEmit",
      build: "tsc -b && vite build",
      "build:pwa": "npm run build",
      preview: "vite preview --host 127.0.0.1",
      "preview:lan": "vite preview --host 0.0.0.0 --port 4175",
      "serve:lan": "npm run build && node server.mjs",
      test: "vitest run src/tests",
      "test:e2e": "playwright test",
      verify: "npm run typecheck && npm run test && npm run build",
      "audit:moderate": "npm audit --audit-level=moderate",
      "cap:sync": "npm run build && cap sync",
      "cap:sync:android": "npm run build && cap sync android",
      "cap:open:android": "cap open android",
    });
  });

  it("configures Capacitor for the VietOrder POS mobile shell", () => {
    const config = readFileSync(rootPath("capacitor.config.ts"), "utf8");

    expect(config).toContain('appId: "com.vietorder.pos"');
    expect(config).toContain('appName: "VietOrder POS"');
    expect(config).toContain('webDir: "dist"');
    expect(config).toContain('androidScheme: "https"');
  });

  it("documents the local, LAN, PWA, Android, and iOS build flows", () => {
    const docs = readFileSync(rootPath("docs", "BUILD_AND_APP_PACKAGING.md"), "utf8");

    expect(docs).toContain("Local Development");
    expect(docs).toContain("LAN Phone and Tablet Testing");
    expect(docs).toContain("PWA Installation Testing");
    expect(docs).toContain("Android Capacitor Build");
    expect(docs).toContain("iOS Capacitor Preparation");
    expect(docs).toContain("npm run serve:lan");
    expect(docs).toContain(".\\gradlew.bat assembleDebug");
  });
});
