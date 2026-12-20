# ARYAN AI

**"Your Intelligence. Your Tools. Your Freedom."**

ARYAN AI is a lightweight, offline-first, cross-platform productivity software ecosystem designed for Windows PC, Android, and Progressive Web App (PWA) installation.

> *Build once. Improve continuously. Give users freedom.*

## Core Modules

- **ARYAN PDF Studio** — Inspect metadata & dimensions, merge PDFs in custom order, split into individual pages (ZIP), extract page ranges, rotate pages, and generate offline sample PDFs (`pdf-lib`).
- **ARYAN Data Studio** — Import CSV & Excel (`.xlsx`/`.xls`), audit empty cells, duplicate rows, whitespace issues, and invalid emails, clean/standardize text, chart distributions (`recharts`), and export formula-safe CSV & Excel files (`xlsx`).
- **ARYAN File Tools** — File metadata inspector with SHA-256 checksums, batch file renamer & ZIP organizer, DEFLATE ZIP compressor, and strictly honest local format converter (`PNG/JPEG/WebP`, `JSON ↔ CSV`, `Text/MD → HTML`).
- **ARYAN Notes** — Categorized, searchable, pinned local notes automatically saved in IndexedDB with JSON export/import backup.
- **ARYAN AI Assistant** — Optional online chat routed safely through a server-side Gemini API proxy (`server.ts`) with local conversation history and graceful offline fallback.
- **Official Download Center** — Built-in view plus standalone GitHub Pages site at `download-center/index.html`.
- **Modular Expansion Registry** — Reserved slots for Coding Studio, Photo Studio, Video Studio, Business Manager, Cricket Manager, and Advanced Data Analyst (`src/lib/registry.ts`).

## Folder Structure

```text
├── android-config/           # Minimal Android permissions reference
├── docs/                     # Installation, build, testing, privacy, checklist
├── download-center/          # Standalone GitHub Pages download site
├── public/                   # PWA SVG & PNG icons (including maskable)
├── src/
│   ├── __tests__/            # Automated unit tests
│   ├── assets/images/        # Original generated brand artwork
│   ├── components/           # Modular lazy-loaded UI studios & views
│   ├── hooks/                # PWA install & connectivity hooks
│   ├── lib/                  # IndexedDB, PDF, Data, File, i18n, registry
│   ├── App.tsx               # App shell with lazy loading & dual theme
│   ├── index.css             # Tailwind v4 tokens & @custom-variant dark
│   └── main.tsx              # PWA service worker registration
├── src-tauri/                # Windows desktop Tauri v2 configuration
├── .github/workflows/        # GitHub Pages & Release build workflows
├── capacitor.config.ts       # Android Capacitor configuration
├── server.ts                 # Express server + /api/assistant Gemini proxy
└── vite.config.ts            # Vite + VitePWA offline precaching config
```

## Quick Start (Optimized for Windows 11 / 4 GB RAM)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. All core modules run locally without any API key or subscription. To enable the optional server-side AI Assistant locally, copy `.env.example` to `.env` and set `GEMINI_API_KEY`.

## Testing & Verification

```bash
npm run lint     # TypeScript strict check
npm test         # Automated unit tests (PDF, data cleaning, CSV safety, page ranges)
npm run build    # Production web + PWA bundle
```

## Platform Status (Honest Reporting)

- **Web / PWA:** Active and buildable immediately via `npm run build`.
- **Windows EXE (`ARYAN-AI-Setup.exe`):** Tauri v2 configuration complete in `src-tauri/`. Installer binary is **not yet compiled** in this container; build locally with Rust + Tauri or via `.github/workflows/release.yml`.
- **Android APK (`ARYAN-AI.apk`):** Capacitor configuration complete in `capacitor.config.ts`. APK binary is **not yet compiled** in this container; build via Android Studio/Gradle or `.github/workflows/release.yml`.
- **Download Center:** Ready to deploy free on GitHub Pages via `.github/workflows/pages.yml`. Update `YOUR_USER/YOUR_REPO` in `download-center/index.html` after publishing your first release.

## Documentation

- [Installation Guide](docs/INSTALLATION.md)
- [Build Guide (Web, Windows EXE, Android APK)](docs/BUILD_GUIDE.md)
- [Testing Guide](docs/TESTING.md)
- [Privacy Policy](docs/PRIVACY_POLICY.md)
- [Release Checklist](docs/RELEASE_CHECKLIST.md)
