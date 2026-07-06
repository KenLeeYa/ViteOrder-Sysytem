import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const serverSource = () => readFileSync(join(process.cwd(), "server.mjs"), "utf8");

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
});
