import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const requiredFiles = [
  'dist/index.html',
  'dist/manifest.webmanifest',
  'dist/sw.js',
  'dist/pwa-192x192.png',
  'dist/pwa-512x512.png',
  'dist/pwa-maskable-512x512.png',
  'dist/apple-touch-icon.png',
  'dist/icon.svg',
  'src-tauri/tauri.conf.json',
  'src-tauri/icons/32x32.png',
  'src-tauri/icons/128x128.png',
  'src-tauri/icons/128x128@2x.png',
  'src-tauri/icons/icon.ico',
  'capacitor.config.ts',
  'android-config/icon-512.png',
  'android-config/splash.png',
  'android-config/AndroidManifest.permissions.xml',
  'download-center/index.html',
  'download-center/icon.svg',
  'download-center/pwa-192x192.png',
  'download-center/pwa-512x512.png',
  '.github/workflows/pages.yml',
  '.github/workflows/release.yml',
  'README.md',
  'docs/PRIVACY_POLICY.md',
  'docs/RELEASE_CHECKLIST.md',
];

let missing = 0;
console.log('ARYAN AI Release Readiness Check\n' + '='.repeat(36));

for (const rel of requiredFiles) {
  const full = path.resolve(process.cwd(), rel);
  if (fs.existsSync(full)) {
    const stat = fs.statSync(full);
    console.log(`[OK] ${rel} (${stat.size} bytes)`);
  } else {
    console.log(`[MISSING] ${rel}`);
    missing++;
  }
}

// Check built web manifest validity
const manifestPath = path.resolve(process.cwd(), 'dist/manifest.webmanifest');
if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const hasIcons = Array.isArray(manifest.icons) && manifest.icons.length >= 3;
  console.log(`\nManifest check: name="${manifest.name}", display="${manifest.display}", icons=${manifest.icons?.length ?? 0} ${hasIcons ? '[OK]' : '[WARN]'}`);
}

// Print SHA-256 of native assets prepared for release
const hashTargets = ['dist/sw.js', 'src-tauri/icons/icon.ico', 'android-config/splash.png'];
console.log('\nSHA-256 Checksums:');
for (const rel of hashTargets) {
  const full = path.resolve(process.cwd(), rel);
  if (fs.existsSync(full)) {
    const sum = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
    console.log(`  ${sum}  ${rel}`);
  }
}

if (missing > 0) {
  console.error(`\nCheck failed: ${missing} required file(s) missing.`);
  process.exit(1);
}

console.log('\nAll web/PWA, Tauri Windows config, Capacitor Android config, Download Center, and GitHub CI files are verified.');
