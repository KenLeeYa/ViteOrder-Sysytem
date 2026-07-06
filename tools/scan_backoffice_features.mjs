import { chromium } from "@playwright/test";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { writeFile } from "node:fs/promises";

const startUrl = process.env.SCAN_START_URL || "https://login.ichefpos.com/";
const maxLinks = 80;
const outputFile = "feature_scan_output.json";
const skippedPattern = /logout|signout|delete|destroy|remove|void|refund|cancel|archive|disable/i;

function sameOrigin(url, origin) {
  try {
    return new URL(url).origin === origin;
  } catch {
    return false;
  }
}

function normalizeUrl(href, baseUrl) {
  try {
    const url = new URL(href, baseUrl);
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

async function visibleTexts(locator, limit = 120) {
  const values = [];
  const count = Math.min(await locator.count(), limit);
  for (let index = 0; index < count; index += 1) {
    const item = locator.nth(index);
    if (!(await item.isVisible().catch(() => false))) continue;
    const text = (await item.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
    if (text) values.push(text);
  }
  return [...new Set(values)];
}

async function scanPage(page) {
  const links = [];
  const linkCount = Math.min(await page.locator("a[href]").count(), 160);
  for (let index = 0; index < linkCount; index += 1) {
    const link = page.locator("a[href]").nth(index);
    if (!(await link.isVisible().catch(() => false))) continue;
    const text = (await link.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
    const href = await link.getAttribute("href").catch(() => null);
    if (!href || skippedPattern.test(href) || skippedPattern.test(text)) continue;
    links.push({ text, href });
  }

  return {
    url: page.url(),
    title: await page.title(),
    headings: await visibleTexts(page.locator("h1,h2,h3,h4,h5,h6")),
    navigationItems: await visibleTexts(page.locator("nav a, nav button, [role='navigation'] a, [role='navigation'] button, aside a, aside button")),
    links,
    buttons: (await visibleTexts(page.locator("button, [role='button']"))).filter((text) => !skippedPattern.test(text)),
    tabs: await visibleTexts(page.locator("[role='tab'], .tab, [data-tab]")),
    formLabelsAndPlaceholders: [
      ...await visibleTexts(page.locator("label")),
      ...await page.locator("input[placeholder], textarea[placeholder]").evaluateAll((items) => items
        .map((item) => item.getAttribute("placeholder"))
        .filter(Boolean)),
    ],
    tableHeaders: await visibleTexts(page.locator("th, [role='columnheader']")),
  };
}

async function main() {
  console.warn("Do not upload credentials, cookies, storageState, raw HAR, or sensitive customer/sales data.");
  console.warn("This tool only records visible page structure. It does not store cookies, localStorage, sessionStorage, screenshots, HAR files, or response bodies.");

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ recordHar: undefined, storageState: undefined });
  const page = await context.newPage();
  await page.goto(startUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });

  const rl = createInterface({ input, output });
  await rl.question("Log in manually in the opened browser if you are authorized, navigate to the page to inspect, then press Enter here to scan visible features. ");
  rl.close();

  const origin = new URL(page.url()).origin;
  const queue = [page.url()];
  const visited = new Set();
  const pages = [];

  while (queue.length && visited.size < maxLinks) {
    const url = queue.shift();
    if (!url || visited.has(url) || !sameOrigin(url, origin) || skippedPattern.test(url)) continue;
    visited.add(url);

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 }).catch(() => null);
    const result = await scanPage(page);
    pages.push(result);

    for (const link of result.links) {
      const normalized = normalizeUrl(link.href, page.url());
      if (normalized && sameOrigin(normalized, origin) && !visited.has(normalized) && !skippedPattern.test(normalized)) {
        queue.push(normalized);
      }
      if (visited.size + queue.length >= maxLinks) break;
    }
  }

  await writeFile(outputFile, JSON.stringify({
    scannedAt: new Date().toISOString(),
    startUrl,
    origin,
    pageCount: pages.length,
    pages,
  }, null, 2));

  await context.close();
  await browser.close();
  console.log(`Wrote ${outputFile}`);
  console.warn("Review and sanitize the JSON before sharing. Do not upload credentials, cookies, storageState, raw HAR, or sensitive customer/sales data.");
}

main().catch((error) => {
  console.error(error?.message || error);
  process.exit(1);
});
