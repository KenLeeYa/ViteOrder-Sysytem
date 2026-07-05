const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;
const MAX_IMAGE_DATA_URL_LENGTH = 1_000_000;

export function neutralizeCsvFormula(value: string) {
  return CSV_FORMULA_PREFIX.test(value) ? `'${value}` : value;
}

export function isSafeImageUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) return false;
  if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,[a-z0-9+/=\s]+$/i.test(trimmed)) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function normalizeSafeImageUrl(value?: string) {
  const trimmed = (value || "").trim();
  return isSafeImageUrl(trimmed) ? trimmed : "";
}
