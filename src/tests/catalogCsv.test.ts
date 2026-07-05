import { describe, expect, it } from "vitest";
import { noteGroupExportRows, parseCsv, productExportRows, splitList, toCsv } from "../lib/catalogCsv";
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
  it("ships local image references for every seed product", () => {
    const data = createSeedData();

    data.products.forEach((product) => {
      expect(product.imageUrl, `${product.id}.imageUrl`).toMatch(/^\/menu-images\/.+\.(jpg|png|webp)$/);
    });
  });
});

describe("catalog note translations", () => {
  it("ships complete note translations for every supported customer language", () => {
    const data = createSeedData();
    const noteFields = ["labelEn", "labelVi", "labelJa", "labelKo", "labelTh", "labelMs"] as const;
    const groupFields = ["nameEn", "nameVi", "nameJa", "nameKo", "nameTh", "nameMs"] as const;

    data.productNoteOptions.forEach((note) => {
      noteFields.forEach((field) => expect(note[field], `${note.id}.${field}`).toBeTruthy());
    });
    data.productNoteGroups.forEach((group) => {
      groupFields.forEach((field) => expect(group[field], `${group.id}.${field}`).toBeTruthy());
    });

    expect(noteGroupExportRows(data)[0]).toMatchObject({
      name_en: expect.any(String),
      name_vi: expect.any(String),
      name_ja: expect.any(String),
      name_ko: expect.any(String),
      name_th: expect.any(String),
      name_ms: expect.any(String),
    });
  });
});
