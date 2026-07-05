import { describe, expect, it } from "vitest";
import { parseCsv, productExportRows, splitList, toCsv } from "../lib/catalogCsv";
import { createSeedData } from "../lib/seed";

describe("catalog CSV helpers", () => {
  it("parses quoted CSV cells and full-width list separators", () => {
    const rows = parseCsv('name,notes\n"牛肉湯河粉","原味；酸辣"\n');

    expect(rows).toEqual([{ name: "牛肉湯河粉", notes: "原味；酸辣" }]);
    expect(splitList(rows[0].notes)).toEqual(["原味", "酸辣"]);
  });

  it("exports imported menu products from the seed catalog", () => {
    const data = createSeedData();
    const rows = productExportRows(data);

    expect(rows).toHaveLength(23);
    expect(rows.some((row) => row.name_zh === "牛肉湯河粉" && row.price === "150")).toBe(true);
    expect(toCsv(rows)).toContain("category_name_zh");
  });
});
