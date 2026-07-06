# iCHEF Feature Scan Workflow

## Purpose

This workflow helps you manually inspect an iCHEF backoffice account that you are authorized to access and generate a visible feature inventory for VietOrder planning.

The scanner does not automate login, does not store credentials, does not save cookies, does not save Playwright storageState, does not read localStorage/sessionStorage, does not export HAR files, does not take screenshots by default, does not click buttons, and does not submit forms.

## Install Dependencies

```bash
npm install
npx playwright install --with-deps
```

## Run Scanner

macOS/Linux:

```bash
SCAN_START_URL=https://login.ichefpos.com/ npm run scan:ichef
```

Windows PowerShell:

```powershell
$env:SCAN_START_URL="https://login.ichefpos.com/"
npm run scan:ichef
```

## Manual Steps

1. Browser opens.
2. You manually log into iCHEF.
3. You navigate to the backoffice home page.
4. You return to the terminal and press Enter.
5. Scanner collects visible feature structure only.
6. Scanner outputs `ichef_feature_scan.json`.

Do not commit `ichef_feature_scan.json` unless it has been reviewed, sanitized, and explicitly approved.

## Analyze Scan

After `ichef_feature_scan.json` exists:

```bash
npm run analyze:ichef
```

The analyzer generates:

- `docs/ICHEF_FEATURE_SCAN_ANALYSIS.md`
- `docs/ICHEF_TO_VIETORDER_MAPPING.md`
- `docs/ICHEF_BACKOFFICE_REQUIREMENTS.md`
- `docs/ICHEF_REPORTING_REQUIREMENTS.md`
- `docs/ICHEF_POS_OPERATION_REQUIREMENTS.md`
- `docs/ICHEF_SETTINGS_REQUIREMENTS.md`
- `docs/ICHEF_PERMISSIONS_AUDIT_REQUIREMENTS.md`
- `docs/ICHEF_GITHUB_ISSUES.md`
- `docs/ICHEF_VIETORDER_GAP_QA.md`

The analyzer compares observed iCHEF feature structure against current VietOrder routes, server/API references, OpenAPI docs, and Prisma schema. Coverage is labeled as:

- `Covered`
- `Partial`
- `Missing`

This is a static QA aid. It helps identify gaps, but final implementation priority still needs product review.

## One-Command Local Workflow

```bash
npm run scan:ichef:analyze
```

This still requires you to manually log in and press Enter in the terminal.

## Sanitize Before Sharing

```bash
npm run sanitize:ichef
```

Output:

```text
ichef_feature_scan.sanitized.json
```

The sanitizer is non-destructive. It keeps the original scan file unchanged.

## Important Security Warnings

- Do not commit credentials.
- Do not put iCHEF Store ID, Login ID, or password into code.
- Do not put iCHEF credentials into environment variables.
- Do not put iCHEF credentials into GitHub secrets.
- Do not commit cookies.
- Do not commit Playwright storageState.
- Do not commit raw HAR files.
- Do not automate login with credentials.
- Do not upload real customer/member/sales data.
- Do not scrape systems without authorization.
- Do not click destructive buttons.
- Do not submit forms.
- Do not modify iCHEF data.
- Scanner is for authorized feature inventory only.

## What the Scanner Collects

- URL and safe route/path information.
- Page title.
- Headings.
- Visible navigation text.
- Visible links.
- Visible buttons.
- Visible tabs.
- Visible form labels/placeholders.
- Visible table headers.
- Basic page metadata.

It does not infer hidden backend APIs from network traffic.
