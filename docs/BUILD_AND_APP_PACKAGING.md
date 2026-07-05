# VietOrder Build and App Packaging

This guide covers local development, LAN restaurant testing, PWA install checks, and Capacitor Android packaging for the VietOrder POS web app.

## 1. Local Development

Install dependencies:

```bash
npm install
```

Run the local Vite development server:

```bash
npm run dev
```

Open the app from the same computer:

```text
http://127.0.0.1:5173
```

`npm run dev` is for local browser development only. Phone and tablet devices on the same Wi-Fi usually cannot access `127.0.0.1` from another device.

## 2. Local Production Build

Build the production frontend:

```bash
npm run build
```

Preview the production build on the same computer:

```bash
npm run preview
```

Run the full web verification set:

```bash
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm audit --audit-level=moderate
```

The combined command is:

```bash
npm run verify
```

## 3. LAN Phone and Tablet Testing

Use this mode when you want a phone or tablet on the same Wi-Fi to open the Vite dev server:

```bash
npm run dev:lan
```

Open from the phone or tablet:

```text
http://YOUR_COMPUTER_LAN_IP:5175
```

Find the LAN IP on Windows:

```powershell
ipconfig
```

Use the IPv4 address of the active Wi-Fi or Ethernet adapter.

## 4. LAN Multi-Device Restaurant Testing

Use this mode for realistic local restaurant testing with multiple devices sharing the same production frontend and local JSON API:

```bash
npm run serve:lan
```

Open from POS, kitchen tablet, manager tablet, or customer QR device:

```text
http://YOUR_COMPUTER_LAN_IP:4175
```

Mode differences:

`npm run dev` starts Vite for local browser development only.

`npm run dev:lan` starts Vite on `0.0.0.0` so phones and tablets on the same Wi-Fi can open the dev server.

`npm run serve:lan` builds the production frontend and serves it through `server.mjs`, allowing multiple devices to share the same local JSON data API.

## 5. PWA Installation Testing

Build and preview over LAN:

```bash
npm run build
npm run preview:lan
```

Open:

```text
http://YOUR_COMPUTER_LAN_IP:4175
```

PWA files to verify:

- `public/manifest.webmanifest`
- `public/offline.html`
- `public/sw.js`
- `public/app-icon-192.png`
- `public/app-icon-512.png`
- `public/app-icon-maskable-512.png`
- `public/apple-touch-icon.png`
- `src/components/PwaInstallPrompt.tsx`
- `src/components/MobileBottomNav.tsx`

PWA install notes:

- Production HTTPS is required for normal PWA installation.
- Localhost is treated as a secure origin by browsers.
- LAN IP addresses usually need HTTPS for full service worker and install behavior.
- For same-Wi-Fi testing without HTTPS, use LAN mode for functional testing and use localhost or a real HTTPS domain for final PWA install checks.

## 6. Android Capacitor Build

Capacitor is configured with:

```text
appId: com.vietorder.pos
appName: VietOrder POS
webDir: dist
androidScheme: https
```

Build and sync Android:

```bash
npm run build
npx cap sync android
```

Open Android Studio:

```bash
npx cap open android
```

Windows PowerShell debug APK:

```powershell
npm install
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

Expected APK:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

macOS/Linux debug APK:

```bash
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

Expected APK:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Android release AAB, Windows PowerShell:

```powershell
cd android
.\gradlew.bat bundleRelease
```

Android release AAB, macOS/Linux:

```bash
cd android
./gradlew bundleRelease
```

Expected AAB:

```text
android/app/build/outputs/bundle/release/app-release.aab
```

Release signing is a future production step. Never commit keystore files, keystore passwords, signing passwords, or private API secrets.

## 7. iOS Capacitor Preparation

iOS builds are not expected to pass on Windows or non-macOS environments. Prepare iOS on macOS only:

```bash
npm install @capacitor/ios
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

Requirements:

- macOS
- Xcode
- Apple Developer Account
- Valid bundle identifier
- Signing team
- TestFlight setup

Use `com.vietorder.pos` or a production-specific bundle identifier approved by the Apple Developer account.

## 8. Environment Variables

Example frontend settings:

```env
VITE_APP_NAME="VietOrder POS"
VITE_DATA_MODE="local"
VITE_API_BASE_URL="http://localhost:4175"
VITE_ENABLE_PWA="true"
```

`VITE_DATA_MODE=local` keeps the current local/demo/LAN data mode.

`VITE_DATA_MODE=api` is reserved for the production backend API mode.

`VITE_API_BASE_URL` points to the production API or the LAN server URL.

## 9. Troubleshooting

Phone cannot connect to LAN server:

- Confirm the computer and phone are on the same Wi-Fi.
- Use the computer LAN IPv4 address, not `localhost`.
- Allow Node.js through Windows Defender Firewall.
- Confirm the server is running on the expected port.

PWA install button does not appear:

- Confirm the app is served over HTTPS or localhost.
- Confirm `manifest.webmanifest` is reachable.
- Confirm service worker registration is not blocked by the browser.
- Try Chrome on Android for the most predictable install prompt behavior.

Android sync fails:

- Run `npm run build` first.
- Confirm `capacitor.config.ts` uses `webDir: "dist"`.
- Run `npx cap sync android` again.

Android debug build fails:

- Install Android Studio.
- Install Android SDK Platform and Build Tools.
- Configure `ANDROID_HOME` or `ANDROID_SDK_ROOT`.
- Open `android/` in Android Studio and let Gradle finish syncing.

## 10. Final Verification Checklist

Run:

```bash
npm install
npm run typecheck
npm run test
npm run build
npm run preview
npm run test:e2e
npm audit --audit-level=moderate
npm run build
npx cap sync android
```

If Android SDK is installed, also run:

Windows PowerShell:

```powershell
cd android
.\gradlew.bat assembleDebug
```

macOS/Linux:

```bash
cd android
./gradlew assembleDebug
```

Route checklist:

- `/`
- `/login`
- `/pos`
- `/orders`
- `/orders/:id`
- `/kitchen`
- `/dashboard`
- `/reports/daily`
- `/reports/products`
- `/admin/products`
- `/admin/categories`
- `/admin/product-notes`
- `/admin/settings`
- `/menu`
- `/menu/:branchId`

