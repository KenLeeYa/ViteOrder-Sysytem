import { readFile, writeFile } from "node:fs/promises";

const [inputFile, outputFile] = process.argv.slice(2);

if (!inputFile || !outputFile) {
  console.error("Usage: node tools/sanitize_har.mjs input.har output.sanitized.har");
  process.exit(1);
}

const secretHeaderPattern = /^(authorization|cookie|set-cookie|x-csrf-token|x-xsrf-token|x-auth-token)$/i;
const secretQueryPattern = /(token|secret|session|auth|code|key|csrf|xsrf|jwt|signature)/i;

function sanitizeUrl(rawUrl) {
  const url = new URL(rawUrl);
  for (const key of [...url.searchParams.keys()]) {
    if (secretQueryPattern.test(key)) url.searchParams.set(key, "[REDACTED]");
  }
  return `${url.origin}${url.pathname}${url.search}`;
}

function sanitizeHeaders(headers = []) {
  return headers
    .filter((header) => !secretHeaderPattern.test(header.name || ""))
    .map((header) => ({ name: header.name, value: header.value }));
}

function sanitizeEntry(entry) {
  const request = entry.request || {};
  const response = entry.response || {};
  const sanitized = {
    startedDateTime: entry.startedDateTime,
    time: entry.time,
    request: {
      method: request.method,
      url: sanitizeUrl(request.url),
      httpVersion: request.httpVersion,
      headers: sanitizeHeaders(request.headers),
      queryString: [],
      cookies: [],
      headersSize: request.headersSize,
      bodySize: 0,
    },
    response: {
      status: response.status,
      statusText: response.statusText,
      httpVersion: response.httpVersion,
      headers: sanitizeHeaders(response.headers),
      cookies: [],
      content: {
        size: response.content?.size ?? 0,
        mimeType: response.content?.mimeType || "",
      },
      redirectURL: response.redirectURL,
      headersSize: response.headersSize,
      bodySize: 0,
    },
  };

  if (response.redirectURL) sanitized.response.redirectURL = sanitizeUrl(response.redirectURL);
  return sanitized;
}

const har = JSON.parse(await readFile(inputFile, "utf8"));
const sanitized = {
  log: {
    version: har.log?.version || "1.2",
    creator: har.log?.creator || { name: "VietOrder HAR sanitizer", version: "1.0.0" },
    pages: [],
    entries: (har.log?.entries || []).map(sanitizeEntry),
  },
};

await writeFile(outputFile, JSON.stringify(sanitized, null, 2));
console.log(`Wrote sanitized HAR to ${outputFile}`);
