# Playwright Setup

## Install

```bash
npm install
npx playwright install --with-deps
```

On Windows, Playwright installs browser binaries. On Linux CI, `--with-deps` also installs required system packages.

## Run Tests

```bash
npm run test:e2e
```

The default config starts the Vite dev server automatically with:

```bash
npm run dev
```

Default base URL:

```text
http://127.0.0.1:5173
```

If another local process already owns port `5173`, use a temporary override:

```bash
PLAYWRIGHT_BASE_URL=http://127.0.0.1:5174 npm run test:e2e
```

Windows PowerShell:

```powershell
$env:PLAYWRIGHT_BASE_URL="http://127.0.0.1:5174"
npm run test:e2e
```

## UI Mode

```bash
npm run test:e2e:ui
```

## Headed Mode

```bash
npm run test:e2e:headed
```

## Debug Mode

```bash
npm run test:e2e:debug
```

## Mobile Tests

```bash
npm run test:e2e:mobile
```

This runs the `mobile-chrome` project using a Pixel-like Android viewport.

## LAN Tests

Start the LAN production-style server first:

```bash
npm run serve:lan
```

Then run LAN verification:

```bash
PLAYWRIGHT_BASE_URL=http://YOUR_LAN_IP:4175 npm run test:e2e:lan
```

Windows PowerShell:

```powershell
$env:PLAYWRIGHT_BASE_URL="http://YOUR_LAN_IP:4175"
npm run test:e2e:lan
```

The LAN config does not start a server automatically.

## Open Report

```bash
npm run test:e2e:report
```

## Codegen

```bash
npm run pw:codegen
```

## Safe Backoffice Feature Scanner

The scanner is for user-owned or authorized backoffice inspection only. It opens Chromium in headed mode and waits for manual login. It does not accept credentials as arguments and does not save cookies, storageState, HAR, screenshots, localStorage, sessionStorage, or response bodies.

```bash
SCAN_START_URL=https://login.ichefpos.com/ npm run scan:features
```

Windows PowerShell:

```powershell
$env:SCAN_START_URL="https://login.ichefpos.com/"
npm run scan:features
```

Output:

```text
feature_scan_output.json
```

Review and sanitize the JSON before sharing.

## HAR Sanitizer

If you manually export a HAR file, sanitize it before sharing:

```bash
node tools/sanitize_har.mjs input.har output.sanitized.har
```

The sanitizer removes cookies, authorization headers, set-cookie headers, CSRF-like headers, request bodies, response bodies, and token-like query parameters. It does not upload files anywhere.

## Security Warnings

- Never commit credentials.
- Never commit cookies.
- Never commit Playwright `storageState`.
- Never commit raw HAR files.
- Never upload sensitive customer, employee, invoice, payment, or sales data.
- Do not scrape systems without authorization.
- Do not automate destructive actions.
- Do not store third-party credentials.
- Do not run the feature scanner in CI.

## Useful Scripts

```bash
npm run pw:install
npm run pw:version
npm run test:e2e
npm run test:e2e:chromium
npm run test:e2e:mobile
npm run test:e2e:lan
npm run verify:e2e
```
