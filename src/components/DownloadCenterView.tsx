import React from 'react';
import { Download, Globe, Monitor, Smartphone, Terminal } from 'lucide-react';
import { APP_VERSION } from '../lib/registry';
import { PWAInstallButton } from './PWAInstallButton';

interface DownloadCenterViewProps {
  onOpenDocs: () => void;
}

export const DownloadCenterView: React.FC<DownloadCenterViewProps> = ({ onOpenDocs }) => {
  return (
    <div className="space-y-8 animate-view-enter">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 sm:p-8">
        <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
          ARYAN AI Official Download Center · Release v{APP_VERSION}
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          Download ARYAN AI Across Every Platform
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
          Free core functionality, local-first privacy, and full offline support. Download the complete source archive below (opens directly with WinRAR, 7-Zip, or Windows Explorer) or install the Progressive Web App.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={`${import.meta.env.BASE_URL}ARYAN-AI-Web-PWA.zip`}
            download="ARYAN-AI-Web-PWA.zip"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Ready App (.zip — PC/Mac/Web)</span>
          </a>
          <a
            href={`${import.meta.env.BASE_URL}ARYAN-AI-Source.zip`}
            download="ARYAN-AI-Source.zip"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Full Source Kit (.zip — Win/Android/iOS)</span>
          </a>
        </div>
        <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
          Both ZIP files open directly in WinRAR, 7-Zip, Windows Explorer, macOS Archive Utility, and mobile file managers.
        </p>
      </section>

      {/* Platform Targets */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Windows */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400">
              <Monitor className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Windows 10 / 11 · Tauri v2
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
              Windows PC
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Instant launch via <code className="font-mono text-xs">START-PC-WINDOWS.bat</code> in the Ready App ZIP. Native <span className="font-mono text-xs">ARYAN-AI-Setup.exe</span> config is in <code className="font-mono text-xs">src-tauri/</code>.
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              ZIP launcher ready now
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-400">
              Native .exe requires Tauri/Rust build
            </div>
          </div>
        </div>

        {/* Android */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Android 8.0+ · Capacitor
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
              Android Mobile
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Install immediately via Chrome PWA. Native <span className="font-mono text-xs">ARYAN-AI.apk</span> config, splash screen & icons are ready in <code className="font-mono text-xs">android-config/</code>.
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              PWA install ready now
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-400">
              Native .apk requires Android SDK build
            </div>
          </div>
        </div>

        {/* iOS */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              iPhone & iPad · Safari / Capacitor
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
              iOS (Apple)
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              In Safari tap <strong>Share → Add to Home Screen</strong> to install offline. Native <code className="font-mono text-xs">ios-config/</code> & 1024px AppIcon included in source ZIP.
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Safari Home Screen ready now
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-400">
              Native .ipa requires macOS + Xcode
            </div>
          </div>
        </div>

        {/* PWA */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400">
              <Globe className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              All Modern Browsers
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
              Universal PWA
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              One installable app across Windows, macOS, Linux, Android, and iOS with Service Worker offline startup.
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Active and ready to install
            </div>
            <PWAInstallButton label="Install PWA Now" className="w-full" />
          </div>
        </div>
      </section>

      {/* Release Notes & Build Commands */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Download className="h-4 w-4 text-blue-500" aria-hidden="true" />
            <span>Release Notes — v{APP_VERSION}</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
            <li>Launched ARYAN PDF Studio with inspect, merge, split (ZIP), extract range, and rotate.</li>
            <li>Launched ARYAN Data Studio with CSV/Excel import, duplicate/empty/whitespace auditing, text standardization, Recharts charts, and formula-safe export.</li>
            <li>Launched ARYAN File Tools with SHA-256 inspection, batch rename ZIP organizer, honest format converter, and DEFLATE ZIP compression.</li>
            <li>Launched ARYAN Notes with IndexedDB auto-save, categories, search, pinning, and JSON backups.</li>
            <li>Added ARYAN AI Assistant backed by server-side Gemini proxy with offline fallback.</li>
            <li>Added PWA service worker caching, Tauri Windows config, Capacitor Android config, GitHub Pages site, and GitHub Releases workflows.</li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Terminal className="h-4 w-4 text-blue-500" aria-hidden="true" />
            <span>Packaging Commands (GitHub Releases & Local)</span>
          </div>
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs font-mono text-slate-200 leading-relaxed">{`# 1. Build web & PWA bundle
npm run build

# 2. Windows EXE / MSI (Tauri v2)
npm install -D @tauri-apps/cli
npx tauri build

# 3. Android APK (Capacitor)
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
# Then build APK in Android Studio or via Gradle`}</pre>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No fabricated download links are displayed. Once you publish a GitHub Release tagged <code className="font-mono">v1.0.0</code>, update your repository slug inside <code className="font-mono">download-center/index.html</code> to activate direct public downloads.
          </p>
        </div>
      </section>

      {/* Troubleshooting & Contact */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Troubleshooting</h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            If the PWA install button is hidden, verify you are using HTTPS (or localhost) in Chrome, Edge, or Safari. If offline updates appear stale, refresh once while online so the service worker activates the latest cache.
          </p>
          <button
            type="button"
            onClick={onOpenDocs}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Read full documentation & privacy policy →
          </button>
        </div>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Contact & Publishing</h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Configure your official support email, GitHub repository URL, and GitHub Pages address inside <code className="font-mono">download-center/index.html</code> before public launch.
          </p>
        </div>
      </section>
    </div>
  );
};
