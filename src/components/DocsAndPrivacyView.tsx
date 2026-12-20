import React from 'react';
import { APP_VERSION, FUTURE_MODULES } from '../lib/registry';

export const DocsAndPrivacyView: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl animate-view-enter">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Help, Documentation & Privacy Policy
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Transparent documentation on how ARYAN AI processes files, protects your privacy, and scales across platforms.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Quick Start Guide
        </h2>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
          <li>
            <strong>ARYAN PDF Studio:</strong> Upload local PDFs or click Generate Sample PDF to inspect metadata, merge documents in custom order, split every page into a ZIP, extract ranges (e.g. <code className="font-mono text-xs">1-2, 4</code>), or rotate pages.
          </li>
          <li>
            <strong>ARYAN Data Studio:</strong> Import CSV or Excel (.xlsx/.xls) files to detect empty cells, duplicate rows, whitespace problems, and invalid emails. Clean and export CSV (formula-injection protected) or Excel files, and inspect Recharts bar graphs.
          </li>
          <li>
            <strong>ARYAN File Tools:</strong> Inspect metadata and SHA-256 hashes, batch rename files into a single ZIP, compress files with DEFLATE levels 1–9, and convert supported formats (PNG/JPEG/WebP, JSON ↔ CSV, Text/MD → HTML).
          </li>
          <li>
            <strong>ARYAN Notes:</strong> Create categorized local notes stored inside IndexedDB. Export and restore backups anytime from Notes or Settings.
          </li>
          <li>
            <strong>ARYAN AI Assistant:</strong> Sends prompts only when you are online and click Send. Requests pass through the server endpoint; conversation history stays locally on your device.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Privacy Policy
        </h2>
        <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            <strong>What stays on your device:</strong> All PDF files, spreadsheets, uploaded files, SHA-256 hashes, renamed archives, notes, favorites, theme/language settings, and AI conversation logs stay strictly on your device using in-memory processing and IndexedDB.
          </p>
          <p>
            <strong>What optional online services receive:</strong> Only when you explicitly send a message in ARYAN AI Assistant while online is your prompt and recent conversation context transmitted through the application server to the configured Gemini AI backend. Files processed in PDF Studio, Data Studio, and File Tools are never uploaded.
          </p>
          <p>
            <strong>Tracking & Telemetry:</strong> ARYAN AI includes zero analytics trackers, zero advertising scripts, zero hidden data collection, and zero embedded private API keys in browser source code.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Security & Safe Architecture
        </h2>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
          <li>Server-side secret handling keeps AI credentials exclusively in server environment variables.</li>
          <li>Exported CSV cells neutralize leading formula characters (<code className="font-mono text-xs">= + - @</code>) to protect spreadsheet apps.</li>
          <li>Generated HTML exports and React UI views escape user content safely to prevent script injection.</li>
          <li>Backup JSON restore validates schema headers and field types before writing to IndexedDB.</li>
          <li>Tauri Windows and Capacitor Android configurations request minimal file/network permissions only.</li>
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Modular Expansion Architecture (v{APP_VERSION})
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Every module is registered inside <code className="font-mono text-xs">src/lib/registry.ts</code> and lazy-loaded inside <code className="font-mono text-xs">src/App.tsx</code> to keep startup fast even on Windows 11 PCs with 4 GB RAM. Reserved expansion slots include:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
          {FUTURE_MODULES.map((m) => (
            <div key={m.id}>
              <strong>{m.name}</strong> · {m.targetArea} ({m.status})
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
