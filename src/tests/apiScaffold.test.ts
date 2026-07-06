import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const serverSource = () => readFileSync(join(process.cwd(), "server.mjs"), "utf8");
const apiRuntimeSource = () => readFileSync(join(process.cwd(), "server", "apiRuntime.mjs"), "utf8");

describe("backend API scaffold", () => {
  it("exposes the documented health, version, and SSE scaffold endpoints", () => {
    const source = serverSource();

    expect(source).toContain('url.pathname === "/api/health"');
    expect(source).toContain('url.pathname === "/api/version"');
    expect(source).toContain('url.pathname === "/api/events"');
    expect(source).toContain('event: connected');
    expect(source).toContain('event: heartbeat');
  });

  it("keeps scaffolded API errors consistent and non-stack-trace based", () => {
    const source = serverSource();

    expect(source).toContain("sendApiError");
    expect(source).toContain("API_NOT_IMPLEMENTED");
    expect(source).toContain("UNSUPPORTED_MEDIA_TYPE");
    expect(source).toContain("PAYLOAD_TOO_LARGE");
    expect(source).toContain("requestId");
    expect(source).not.toContain("error.stack");
  });

  it("does not route existing MVP LAN endpoints through placeholder APIs", () => {
    const source = serverSource();

    expect(source).toContain('request.url?.startsWith("/api/data")');
    expect(source).toContain('request.url?.startsWith("/api/print-jobs")');
    expect(source).toContain('url.pathname.startsWith("/api/cloudprnt")');
    expect(source).toContain('url.pathname.startsWith("/api/external/")');
  });

  it("connects the production API runtime before Phase 3 placeholders", () => {
    const source = serverSource();
    const runtime = apiRuntimeSource();

    expect(source).toContain("createApiRuntime");
    expect(source).toContain("productionApiRuntime(request, response, url)");
    expect(runtime).toContain("/api/auth/login");
    expect(runtime).toContain("/api/products");
    expect(runtime).toContain("/api/orders");
    expect(runtime).toContain("/api/reports/daily");
    expect(runtime).toContain("idempotency");
  });
});
