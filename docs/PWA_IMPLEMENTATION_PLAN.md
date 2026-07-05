# PWA Implementation Plan

## Scope

Stage 1 turns VietOrder into an installable mobile web app while preserving the current LAN testing flow and the production `server.mjs` deployment path.

## Implemented in the Initial PWA PR

- `public/manifest.webmanifest`
  - Standalone display mode.
  - App name: `VietOrder POS`.
  - Start URL: `/pos`.
  - Theme color: `#111827`.
  - Background color: `#ffffff`.
  - Orientation: `portrait-primary`; kitchen layout remains responsive for tablet landscape.
  - Android and desktop PNG icons.
  - Maskable icon.
  - App categories.
- `public/app-icon-192.png`
- `public/app-icon-512.png`
- `public/app-icon-maskable-512.png`
- `public/apple-touch-icon.png`
- `public/offline.html`
  - Dedicated offline fallback.
- `public/sw.js`
  - App shell cache.
  - Navigation fallback to `offline.html`.
  - Static asset runtime caching.
  - API requests stay network-only.
- `src/components/PwaInstallPrompt.tsx`
  - Staff-facing install prompt.
  - Uses `beforeinstallprompt` when supported.
  - Falls back to iOS Safari manual home-screen instructions.
- `src/components/MobileBottomNav.tsx`
  - Staff mobile navigation for POS, orders, kitchen, and dashboard routes based on role permissions.
- `src/styles.css`
  - Dynamic viewport height.
  - Safe-area aware content spacing.
  - Install prompt layout.
- `server.mjs`
  - Adds `image/webp` static content type.
- Tests
  - Source-level PWA asset checks.
  - Mobile E2E route checks through bottom navigation.

## LAN and HTTPS Behavior

- LAN testing remains available through:

```bash
npm run dev:lan
```

- Production-like LAN server remains available through:

```bash
npm run serve:lan
```

- Full PWA service worker behavior requires a secure context. Localhost works for development; production must use HTTPS.

## Validation Checklist

Run before merging:

```bash
npm run test
npm run build
npm run test:e2e
```

Manual checks:

- Open the app on Android Chrome over HTTPS.
- Confirm install prompt appears.
- Install the app and open it from the home screen.
- Visit POS, orders, kitchen, dashboard, reports.
- Disable network and refresh a previously loaded page.
- Confirm `offline.html` appears for unavailable navigation.
- Confirm `/menu/:branchId` still works for customer QR.

## Next PWA Enhancements

- Add screenshots to the manifest after production screens are finalized.
- Add shortcuts for POS, orders, and kitchen.
- Add a visible stale/offline status indicator in the app shell.
- Add Workbox or a typed service worker build step if caching rules grow.
- Add Web Push after the production API and identity model are in place.

## Non-Goals for Stage 1

- No PostgreSQL migration in this PR.
- No native Android/iOS project in this PR.
- No offline order queue in this PR.
- No payment secret handling in frontend code.
