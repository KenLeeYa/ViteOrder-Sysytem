import { describe, expect, it } from "vitest";
import { createId } from "../lib/id";

describe("id generation", () => {
  it("creates a prefixed id on all browsers", () => {
    expect(createId("order")).toMatch(/^order-/);
  });
});
