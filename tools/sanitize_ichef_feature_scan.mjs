import { readFile, writeFile } from "node:fs/promises";

const inputFile = process.argv[2] || "ichef_feature_scan.json";
const outputFile = process.argv[3] || "ichef_feature_scan.sanitized.json";

const replacements = [
  [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]"],
  [/\b(?:\+?886[-\s]?)?0?9\d{2}[-\s]?\d{3}[-\s]?\d{3}\b/g, "[REDACTED_PHONE]"],
  [/\b0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}\b/g, "[REDACTED_PHONE]"],
  [/\b\d{10,}\b/g, "[REDACTED_ID]"],
  [/\b[A-Z]{1,4}[-_]?\d{6,}\b/g, "[REDACTED_REFERENCE]"],
  [/(access_token|refresh_token|authorization|cookie|set-cookie|csrf|password|secret|bearer|session)\s*[:=]\s*[^"',\s]+/gi, "$1=[REDACTED]"],
  [/\b(member|customer|client)\s*name\s*[:=]\s*[^"',\n]+/gi, "$1 name=[REDACTED]"],
];

function sanitizeValue(value) {
  if (typeof value === "string") {
    return replacements.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), value);
  }
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sanitizeValue(item)]));
  return value;
}

const raw = JSON.parse((await readFile(inputFile, "utf8")).replace(/^\uFEFF/, ""));
const sanitized = sanitizeValue(raw);
await writeFile(outputFile, JSON.stringify(sanitized, null, 2));
console.log(`Wrote ${outputFile}`);
