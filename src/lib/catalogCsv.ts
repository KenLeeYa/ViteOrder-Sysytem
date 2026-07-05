import type { AppData, ProductNoteGroup, ProductNoteOption } from "./types";
import { neutralizeCsvFormula } from "./security";

export type CsvRow = Record<string, string>;

const truthy = new Set(["1", "true", "yes", "y", "啟用"]);

export function parseCsv(text: string) {
  const source = text.replace(/^\ufeff/, "");
  const rows: string[][] = [];
  let cell = "";
  let row: string[] = [];
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (quoted) {
      if (char === '"' && next === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  row.push(cell);
  rows.push(row);

  const [headers = [], ...body] = rows.filter((candidate) => candidate.some((value) => value.trim()));
  return body.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header.trim(), values[index]?.trim() || ""])),
  );
}

export function toCsv(rows: CsvRow[]) {
  if (rows.length === 0) return "\ufeff";
  const headers = Object.keys(rows[0]);
  const escape = (value: string) => {
    const raw = neutralizeCsvFormula(String(value ?? ""));
    return /[",\n]/.test(raw) ? `"${raw.replaceAll('"', '""')}"` : raw;
  };
  return `\ufeff${[headers, ...rows.map((row) => headers.map((header) => row[header] || ""))]
    .map((row) => row.map(escape).join(","))
    .join("\n")}`;
}

export function downloadText(filename: string, content: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function asBoolean(value: string, fallback = true) {
  if (!value) return fallback;
  return truthy.has(value.trim().toLowerCase());
}

export function splitList(value: string) {
  return value
    .split(/[;；]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function productExportRows(data: AppData): CsvRow[] {
  return data.products.map((product) => {
    const category = data.categories.find((candidate) => candidate.id === product.categoryId);
    return {
      id: product.id,
      category_name_zh: category?.nameZh || "",
      category_name_en: category?.nameEn || "",
      category_name_vi: category?.nameVi || "",
      category_name_ja: category?.nameJa || "",
      category_name_ko: category?.nameKo || "",
      category_name_th: category?.nameTh || "",
      category_name_ms: category?.nameMs || "",
      name_zh: product.nameZh,
      name_en: product.nameEn || "",
      name_vi: product.nameVi || "",
      name_ja: product.nameJa || "",
      name_ko: product.nameKo || "",
      name_th: product.nameTh || "",
      name_ms: product.nameMs || "",
      price: String(product.price),
      description: product.description || "",
      image_url: product.imageUrl || "",
      sort_order: String(product.sortOrder),
      is_active: product.isActive ? "true" : "false",
    };
  });
}

export function noteExportRows(notes: ProductNoteOption[]): CsvRow[] {
  return notes.map((note) => ({
    id: note.id,
    label: note.label,
    label_en: note.labelEn || "",
    label_vi: note.labelVi || "",
    label_ja: note.labelJa || "",
    label_ko: note.labelKo || "",
    label_th: note.labelTh || "",
    label_ms: note.labelMs || "",
    price_delta: String(note.priceDelta || 0),
    sort_order: String(note.sortOrder),
    is_active: note.isActive ? "true" : "false",
  }));
}

export function noteGroupExportRows(data: AppData): CsvRow[] {
  return data.productNoteGroups.map((group) => ({
    id: group.id,
    name: group.name,
    name_en: group.nameEn || "",
    name_vi: group.nameVi || "",
    name_ja: group.nameJa || "",
    name_ko: group.nameKo || "",
    name_th: group.nameTh || "",
    name_ms: group.nameMs || "",
    product_names: group.productIds
      .map((id) => data.products.find((product) => product.id === id)?.nameZh || id)
      .join(";"),
    note_labels: group.noteOptionIds
      .map((id) => data.productNoteOptions.find((note) => note.id === id)?.label || id)
      .join(";"),
    selection_mode: group.selectionMode || "MULTIPLE",
    is_required: group.isRequired ? "true" : "false",
    sort_order: String(group.sortOrder),
    is_active: group.isActive ? "true" : "false",
  }));
}

export type ImportedNote = Partial<ProductNoteOption> & Pick<ProductNoteOption, "label">;
export type ImportedNoteGroup = Partial<ProductNoteGroup> & Pick<ProductNoteGroup, "name" | "productIds" | "noteOptionIds">;
