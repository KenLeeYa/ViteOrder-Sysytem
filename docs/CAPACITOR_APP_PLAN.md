# Capacitor App Plan

## Goal

Package VietOrder as a native-installable Android and iOS app without rewriting the current React/Vite POS into React Native.

## Prerequisites

- Stage 1 PWA merged.
- Production HTTPS deployment available.
- API client abstraction started.
- Backend owns authentication, payment requests, and sensitive integration credentials.
- PostgreSQL migration designed or in progress.

## Recommended Sequence

### 1. Add Capacitor

```bash
npm install @capacitor/core @capacitor/cli
npx cap init VietOrder com.vietorder.pos --web-dir=dist
```

Expected config:

```ts
{
  appId: "com.vietorder.pos",
  appName: "VietOrder",
  webDir: "dist",
  server: {
    androidScheme: "https"
  }
}
```

### 2. Android First

```bash
npm install @capacitor/android
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Build target:

- First deliverable: debug APK for owner/staff testing.
- Later deliverable: internal testing track in Google Play Console.

### 3. iOS Later

```bash
npm install @capacitor/ios
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

Requirements:

- macOS build machine.
- Xcode.
- Apple Developer account.
- Bundle id: `com.vietorder.pos`.
- TestFlight configuration.

### 4. Native App UX

- Apply safe-area padding for status bar and home indicator.
- Keep bottom navigation touch targets at least 44px high.
- Use standalone-friendly routing.
- Avoid relying on browser-only install prompt inside Capacitor.
- Use native splash screen and app icon assets generated from current PWA icons.

### 5. Push Notification Foundation

Add later after production auth/API:

- `@capacitor/push-notifications`
- Device token registration API.
- Store user id, store id, role, platform, token, and last seen timestamp.
- Send notifications for:
  - New QR order.
  - Kitchen ready.
  - Payment completed.
  - External delivery order received.

### 6. Printing

Preferred production path:

- MC-Print3 CloudPRNT through HTTPS.

Native bridge investigation:

- Android Bluetooth printing may be feasible with a Capacitor plugin or custom native plugin.
- iOS Bluetooth printing depends on Star Micronics SDK support and app permissions.
- Keep print jobs server-side so the kitchen/POS app can retry and audit status.

### 7. Payment Handling

Payment secrets must never be bundled into the app.

Flow:

1. App calls backend to create payment request.
2. Backend calls LINE Pay or JKOPay.
3. App opens provider URL or native handoff.
4. Provider calls backend callback/webhook.
5. Backend verifies payment and updates order.
6. App receives real-time update.

## Files Expected in a Future Capacitor PR

- `capacitor.config.ts`
- `android/`
- `ios/` later
- Native icon and splash resources
- Push notification registration module
- Platform detection helpers
- Updated build scripts:

```json
{
  "build:mobile": "npm run build && npx cap sync",
  "android:open": "npx cap open android"
}
```

## React Native / Expo Evaluation Gate

Evaluate React Native or Expo only if at least one of these becomes a hard requirement:

- Deep Bluetooth printer control cannot be solved with CloudPRNT or Capacitor.
- Offline-first native database behavior becomes too complex for IndexedDB.
- Background device features are required beyond Capacitor plugin coverage.
- Native UI performance becomes a measurable bottleneck.
