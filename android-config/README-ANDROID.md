# Android Capacitor Build Reference

Prepared assets included in this directory:
- `icon-512.png` — 512×512 launcher icon source
- `splash.png` — 1080×1920 centered dark navy splash screen (`#0B1220`)
- `AndroidManifest.permissions.xml` — minimal permissions (`INTERNET` + `ACCESS_NETWORK_STATE`)

## Build Commands

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
```

Copy `icon-512.png` and `splash.png` into your Android mipmap/drawable resources (or use `@capacitor/assets`), and ensure `android/app/src/main/AndroidManifest.xml` uses only the minimal permissions from `AndroidManifest.permissions.xml`.

To build the APK:
- Debug APK: `cd android && ./gradlew assembleDebug`
- Signed Release APK: Open in Android Studio → **Build → Generate Signed Bundle / APK → APK**, then rename to `ARYAN-AI.apk`.
