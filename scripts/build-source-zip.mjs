import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const ROOT = process.cwd();
const SOURCE_ZIP_OUT = path.join(ROOT, 'public', 'ARYAN-AI-Source.zip');
const WEB_ZIP_OUT = path.join(ROOT, 'public', 'ARYAN-AI-Web-PWA.zip');

// Explicit safe allowlist — never includes .env, secrets, node_modules, .git, or build caches
const ALLOW_DIRS = [
  'src',
  'public',
  'src-tauri',
  'android-config',
  'ios-config',
  'download-center',
  'docs',
  'scripts',
  '.github',
];

const ALLOW_FILES = [
  '.env.example',
  '.gitignore',
  'README.md',
  'capacitor.config.ts',
  'index.html',
  'metadata.json',
  'package.json',
  'server.ts',
  'tsconfig.json',
  'vite.config.ts',
];

const EXCLUDE_NAMES = new Set([
  'node_modules',
  '.git',
  '.env',
  '.env.local',
  'dist',
  'target',
  'ARYAN-AI-Source.zip',
  'ARYAN-AI-Web-PWA.zip',
]);

async function addDirectory(zip, absDir, relPrefix, excludeExtra = new Set()) {
  if (!fs.existsSync(absDir)) return 0;
  let count = 0;
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDE_NAMES.has(entry.name) || excludeExtra.has(entry.name)) continue;
    const absPath = path.resolve(absDir, entry.name);
    if (!absPath.startsWith(ROOT + path.sep)) continue;
    const relPath = path.posix.join(relPrefix, entry.name);
    if (entry.isDirectory()) {
      count += await addDirectory(zip, absPath, relPath, excludeExtra);
    } else if (entry.isFile()) {
      zip.file(relPath, fs.readFileSync(absPath));
      count++;
    }
  }
  return count;
}

async function buildSourceZip() {
  const zip = new JSZip();
  let fileCount = 0;

  for (const file of ALLOW_FILES) {
    const absPath = path.resolve(ROOT, file);
    if (absPath.startsWith(ROOT + path.sep) && fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      zip.file(`ARYAN-AI/${file}`, fs.readFileSync(absPath));
      fileCount++;
    }
  }

  for (const dir of ALLOW_DIRS) {
    fileCount += await addDirectory(zip, path.resolve(ROOT, dir), `ARYAN-AI/${dir}`);
  }

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  fs.mkdirSync(path.dirname(SOURCE_ZIP_OUT), { recursive: true });
  fs.writeFileSync(SOURCE_ZIP_OUT, buffer);
  console.log(`Created ${SOURCE_ZIP_OUT} (${fileCount} files, ${(buffer.byteLength / (1024 * 1024)).toFixed(2)} MB)`);
}

async function buildWebBundleZip() {
  const distDir = path.resolve(ROOT, 'dist');
  if (!fs.existsSync(distDir)) {
    console.log('Skipping ARYAN-AI-Web-PWA.zip because dist/ does not exist yet (run npm run build first).');
    return;
  }

  const zip = new JSZip();
  let fileCount = 0;
  fileCount += await addDirectory(zip, distDir, 'ARYAN-AI-App/app');

  const winBat = `@echo off
title ARYAN AI - Local App Launcher
cd /d "%~dp0app"
echo Starting ARYAN AI on http://localhost:4173 ...
echo Keep this window open while using ARYAN AI.
where python >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:4173"
  python -m http.server 4173
  goto end
)
where npx >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:4173"
  npx --yes serve -l 4173 .
  goto end
)
echo Please install Python 3 or Node.js to launch the offline local server.
pause
:end
`;

  const macLinuxSh = `#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/app"
echo "Starting ARYAN AI on http://localhost:4173 ..."
if command -v python3 >/dev/null 2>&1; then
  (sleep 1 && (command -v open >/dev/null 2>&1 && open "http://localhost:4173" || xdg-open "http://localhost:4173" || true)) &
  python3 -m http.server 4173
elif command -v npx >/dev/null 2>&1; then
  npx --yes serve -l 4173 .
else
  echo "Please install Python 3 or Node.js to run ARYAN AI locally."
  exit 1
fi
`;

  const readme = `ARYAN AI — Multi-Device Ready Package (PC, Mac, Linux, Android, iOS)
=================================================================

1. Windows PC (Instant Offline Launch)
   - Extract this ZIP with WinRAR, 7-Zip, or Windows Explorer.
   - Double-click "START-PC-WINDOWS.bat".
   - Your browser opens ARYAN AI at http://localhost:4173 with all offline tools active.
   - Click "Install App" in Chrome/Edge to pin ARYAN AI as a standalone desktop app.

2. macOS / Linux
   - Open Terminal inside this folder and run: bash START-MAC-LINUX.sh
   - Opens http://localhost:4173 and works offline via Service Worker + IndexedDB.

3. Android Phone & iPhone / iPad (iOS)
   - Host the "app/" folder on any free HTTPS host (GitHub Pages, Netlify, Cloudflare Pages) OR use your published AI Studio URL.
   - Android Chrome: Open URL -> Tap "Install App" (or Menu -> Add to Home screen).
   - iOS Safari: Open URL -> Tap Share -> "Add to Home Screen".

4. Native Installers (.exe / .apk / .ipa)
   - Native binaries require Rust/Tauri (Windows), Android SDK (Android), and macOS/Xcode (iOS).
   - Use "ARYAN-AI-Source.zip" with GitHub Actions (.github/workflows/release.yml) to compile them automatically.
`;

  zip.file('ARYAN-AI-App/START-PC-WINDOWS.bat', winBat);
  zip.file('ARYAN-AI-App/START-MAC-LINUX.sh', macLinuxSh, { unixPermissions: '755' });
  zip.file('ARYAN-AI-App/README-ALL-DEVICES.txt', readme);
  fileCount += 3;

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  fs.mkdirSync(path.dirname(WEB_ZIP_OUT), { recursive: true });
  fs.writeFileSync(WEB_ZIP_OUT, buffer);
  console.log(`Created ${WEB_ZIP_OUT} (${fileCount} files, ${(buffer.byteLength / (1024 * 1024)).toFixed(2)} MB)`);
}

async function main() {
  const mode = process.argv[2] || 'all';
  if (mode === 'source' || mode === 'all') await buildSourceZip();
  if (mode === 'web' || mode === 'all') await buildWebBundleZip();
}

main().catch((err) => {
  console.error('Failed to build ZIP archives:', err);
  process.exit(1);
});
