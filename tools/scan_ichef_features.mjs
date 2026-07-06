import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const startUrl = process.env.SCAN_START_URL || "https://login.ichefpos.com/";
const outputFile = "ichef_feature_scan.json";
const maxPages = Number(process.env.SCAN_MAX_PAGES || 120);
const unsafePattern = /logout|log-out|signout|sign-out|delete|remove|destroy|void|cancel|refund|archive|disable|deactivate|drop|truncate/i;
const securityNotice = "Visible feature structure only. Do not commit this file unless it is reviewed, sanitized, and explicitly approved.";

function safeText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function normalizeUrl(rawUrl, baseUrl) {
  try {
    const url = new URL(rawUrl, baseUrl);
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

function toPath(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return `${url.pathname}${url.search}`;
  } catch {
    return "";
  }
}

function isSafeSameOrigin(rawUrl, origin) {
  try {
    const url = new URL(rawUrl);
    return url.origin === origin && !unsafePattern.test(url.href);
  } catch {
    return false;
  }
}

async function visibleTexts(page, selector, limit = 160) {
  return page.locator(selector).evaluateAll((items, maxItems) => {
    const values = [];
    for (const item of items.slice(0, maxItems)) {
      const style = window.getComputedStyle(item);
      const box = item.getBoundingClientRect();
      if (style.visibility === "hidden" || style.display === "none" || box.width === 0 || box.height === 0) continue;
      const text = (item.innerText || item.textContent || item.getAttribute("aria-label") || item.getAttribute("title") || "").replace(/\s+/g, " ").trim();
      if (text) values.push(text);
    }
    return [...new Set(values)];
  }, limit);
}

async function extractLinks(page, origin) {
  const links = await page.locator("a[href]").evaluateAll((items) => items.map((item) => ({
    text: (item.innerText || item.textContent || item.getAttribute("aria-label") || item.getAttribute("title") || "").replace(/\s+/g, " ").trim(),
    href: item.getAttribute("href") || "",
    visible: (() => {
      const style = window.getComputedStyle(item);
      const box = item.getBoundingClientRect();
      return style.visibility !== "hidden" && style.display !== "none" && box.width > 0 && box.height > 0;
    })(),
  })));

  return links
    .filter((link) => link.visible)
    .map((link) => {
      const href = normalizeUrl(link.href, page.url());
      return href ? { text: safeText(link.text), href, path: toPath(href) } : null;
    })
    .filter(Boolean)
    .filter((link) => isSafeSameOrigin(link.href, origin))
    .filter((link) => !unsafePattern.test(`${link.text} ${link.href}`));
}

async function extractFormFields(page) {
  return page.locator("label,input,textarea,select").evaluateAll((items) => items.map((item) => {
    const style = window.getComputedStyle(item);
    const box = item.getBoundingClientRect();
    if (style.visibility === "hidden" || style.display === "none" || box.width === 0 || box.height === 0) return null;
    return {
      tag: item.tagName.toLowerCase(),
      text: (item.innerText || item.textContent || "").replace(/\s+/g, " ").trim(),
      name: item.getAttribute("name") || "",
      placeholder: item.getAttribute("placeholder") || "",
      ariaLabel: item.getAttribute("aria-label") || "",
      type: item.getAttribute("type") || "",
    };
  }).filter(Boolean));
}

async function extractTableHeaders(page) {
  return page.locator("table").evaluateAll((tables) => tables.map((table, index) => ({
    index,
    headers: [...table.querySelectorAll("th,[role='columnheader']")]
      .map((item) => (item.innerText || item.textContent || "").replace(/\s+/g, " ").trim())
      .filter(Boolean),
  })).filter((table) => table.headers.length));
}

async function scanCurrentPage(page, origin) {
  const url = page.url();
  return {
    url,
    path: toPath(url),
    title: await page.title().catch(() => ""),
    headings: await visibleTexts(page, "h1,h2,h3,h4"),
    navigation: await visibleTexts(page, "nav a, nav button, aside a, aside button, [role='navigation'] a, [role='navigation'] button, [class*='menu'] a, [class*='nav'] a"),
    links: await extractLinks(page, origin),
    buttons: (await visibleTexts(page, "button,[role='button']")).filter((text) => !unsafePattern.test(text)),
    tabs: await visibleTexts(page, "[role='tab'],[class*='tab']"),
    formFields: await extractFormFields(page),
    tableHeaders: await extractTableHeaders(page),
  };
}

async function main() {
  console.warn("Please login manually in the opened browser.");
  console.warn("Navigate to the backoffice home page.");
  console.warn("Press Enter here after login.");
  console.warn("Do not upload credentials, cookies, storageState, raw HAR, or sensitive customer/member/sales data.");

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ storageState: undefined });
  const page = await context.newPage();
  await page.goto(startUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });

  const rl = createInterface({ input, output });
  await rl.question("Press Enter after manual login and navigation to the authorized backoffice home page. ");
  rl.close();

  const origin = new URL(page.url()).origin;
  const finalUrl = page.url();
  const visited = new Set();
  const queue = [finalUrl];
  const pages = [];

  while (queue.length && pages.length < maxPages) {
    const nextUrl = queue.shift();
    if (!nextUrl || visited.has(nextUrl) || !isSafeSameOrigin(nextUrl, origin)) continue;
    visited.add(nextUrl);

    try {
      await page.goto(nextUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
      const scanned = await scanCurrentPage(page, origin);
      pages.push(scanned);
      for (const link of scanned.links) {
        if (!visited.has(link.href) && !queue.includes(link.href) && pages.length + queue.length < maxPages) queue.push(link.href);
      }
    } catch (error) {
      pages.push({
        url: nextUrl,
        path: toPath(nextUrl),
        title: "",
        headings: [],
        navigation: [],
        links: [],
        buttons: [],
        tabs: [],
        formFields: [],
        tableHeaders: [],
        scanError: error?.message || "Navigation timeout",
      });
    }
  }

  await context.close();
  await browser.close();

  await writeFile(outputFile, JSON.stringify({
    scannedAt: new Date().toISOString(),
    startUrl,
    finalUrl,
    pageCount: pages.length,
    securityNotice,
    pages,
  }, null, 2));

  console.log(`Wrote ${outputFile}`);
  console.warn("Do not commit this JSON unless it is sanitized and explicitly approved after review.");
}

main().catch((error) => {
  console.error(error?.message || error);
  process.exit(1);
});
