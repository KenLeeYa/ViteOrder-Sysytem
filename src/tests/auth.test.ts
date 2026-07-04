import { describe, expect, it } from "vitest";
import { sha256Fallback } from "../lib/auth";
import { DEFAULT_PASSWORD_HASH } from "../lib/seed";

describe("auth hashing", () => {
  it("hashes the demo password without Web Crypto", () => {
    expect(sha256Fallback("ChangeMe123!")).toBe(DEFAULT_PASSWORD_HASH);
  });
});
