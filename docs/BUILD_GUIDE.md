# ARYAN AI — Cross-Platform Build Guide (Low-RAM Friendly)

These instructions are kept lightweight for Windows 11 PCs with **4 GB RAM**. Close unused browser tabs during native compilation, or let GitHub Actions compile the Windows and Android binaries in the cloud for free.

## 1. Web & PWA Build

```bash
npm install
npm run build
```

Output is saved to `dist/`, including the Workbox service worker, `manifest.webmanifest`, and icons.

## 2. Windows Desktop Build (`ARYAN-AI-Setup.exe`)

**Prerequisites:** Node.js 22+, Rust (`rustup`), and Visual Studio C++ Build Tools (with "Desktop development with C++").

```bash
npm install -D @tauri-apps/cli
npx tauri build
```

Output location: `src-tauri/target/release/bundle/nsis/ARYAN AI_1.0.0_x64-setup.exe` (rename to `ARYAN-AI-Setup.exe` when uploading to GitHub Releases).

> **Tip for 4 GB RAM PCs:** Use the included `.github/workflows/release.yml` workflow by pushing a git tag (e.g. `git tag v1.0.0 && git push --tags`). GitHub's cloud runner compiles the installer for free without stressing your laptop.

## 3. Android APK Build (`ARYAN-AI.apk`)

**Prerequisites:** Node.js 22+, Java 21 (Temurin JDK), and Android SDK / Android Studio (or use GitHub Actions).

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
```

Then copy the minimal permissions from `android-config/AndroidManifest.permissions.xml` into `android/app/src/main/AndroidManifest.xml` and generate your APK:

- **Debug APK (quick test):**
  ```bash
  cd android && ./gradlew assembleDebug
  ```
- **Signed Release APK (public release):** Create an upload keystore and build in Android Studio via **Build → Generate Signed Bundle / APK → APK**, then rename to `ARYAN-AI.apk`.

## 4. Free Download Center Website (GitHub Pages)

1. Edit `download-center/index.html` and replace `YOUR_USER/YOUR_REPO` and `support@your-domain.example`.
2. In your GitHub repository, open **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main`. `.github/workflows/pages.yml` automatically publishes `download-center/` for free at `https://<username>.github.io/<repo>/`.
