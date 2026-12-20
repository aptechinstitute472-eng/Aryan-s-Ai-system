# iOS (iPhone & iPad) Guide — ARYAN AI

## Instant Install (Works Today — No Mac Required)

1. Open the hosted **ARYAN AI** URL in **Safari** on your iPhone or iPad.
2. Tap the **Share** button (square with arrow pointing up).
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**. ARYAN AI launches full-screen like a native app with offline caching and local IndexedDB storage.

## Native iOS `.ipa` Build (Requires macOS + Xcode)

Prepared assets included in this directory:
- `icon-1024.png` — opaque 1024×1024 RGB App Store icon (no alpha channel)
- `Info.plist.reference.xml` — minimal permissions & Files app sharing keys

Commands on macOS with Xcode installed:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

In Xcode, select your Apple Developer signing team and build via **Product → Archive** to generate a signed `.ipa` or submit to TestFlight / App Store.
