import React, { useEffect, useRef, useState } from 'react';
import { Download, HardDrive, RefreshCw, Trash2, Upload } from 'lucide-react';
import type { AppSettings, LanguageCode, ThemeMode } from '../lib/types';
import {
  clearAllData,
  exportAllData,
  getStorageBreakdown,
  importAllData,
  type StorageBreakdown,
} from '../lib/db';
import { APP_VERSION } from '../lib/registry';
import { downloadText, formatBytes } from '../lib/utils';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: Partial<AppSettings>) => void;
  onDataCleared: () => void;
  isOnline: boolean;
  dataRevision: number;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onDataCleared,
  isOnline,
  dataRevision,
}) => {
  const [storage, setStorage] = useState<StorageBreakdown | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getStorageBreakdown().then(setStorage);
  }, [dataRevision]);

  const handleExportAll = async () => {
    setError(null);
    try {
      const payload = await exportAllData();
      downloadText(
        JSON.stringify(payload, null, 2),
        `aryan-ai-backup-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      );
      setStatus('Exported complete local backup JSON file.');
    } catch {
      setError('Failed to export local data.');
    }
  };

  const handleImportAll = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setStatus(null);
    try {
      const raw = JSON.parse(await file.text()) as unknown;
      const res = await importAllData(raw);
      setStatus(`Restored ${res.notesRestored} note(s) and ${res.chatsRestored} conversation(s).`);
      onDataCleared();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backup restore failed.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleClearConfirm = async () => {
    setError(null);
    try {
      await clearAllData();
      setConfirmClear(false);
      setStatus('Cleared all local IndexedDB records (notes, conversations, history, and preferences).');
      onDataCleared();
    } catch {
      setError('Failed to clear local database.');
    }
  };

  const handleCheckUpdates = async () => {
    if (!isOnline) {
      setUpdateMsg('You are offline. Connect to the internet to check for newer releases.');
      return;
    }
    if (import.meta.env.VITE_STATIC_HOSTING === 'true') {
      setUpdateMsg(`Running ARYAN AI v${APP_VERSION} (static hosting build). Check GitHub Releases for newer desktop and mobile installers.`);
      return;
    }
    try {
      const res = await fetch('/api/health');
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        throw new Error('non-json');
      }
      const data = (await res.json()) as { version?: string };
      if (data.version && data.version === APP_VERSION) {
        setUpdateMsg(`You are running ARYAN AI v${APP_VERSION} (matches the connected server version).`);
      } else {
        setUpdateMsg(`Local version v${APP_VERSION} · Server version v${data.version ?? 'unknown'}.`);
      }
    } catch {
      setUpdateMsg(`Running ARYAN AI v${APP_VERSION}. Public update checks run against GitHub Releases once published.`);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-view-enter">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Customize appearance, language, local database backups, and application preferences.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}
      {status && (
        <div role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          {status}
        </div>
      )}

      {/* Appearance & Language */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Appearance & Language
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Theme Mode</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Choose deep navy dark mode or clean daylight mode.
            </div>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 w-fit">
            {(['dark', 'light'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ theme: mode })}
                className={`rounded-md px-4 py-1.5 text-xs font-medium capitalize transition-colors ${
                  settings.theme === mode
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Interface Language</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Updates navigation and dashboard labels immediately.
            </div>
          </div>
          <select
            aria-label="Interface Language"
            value={settings.language}
            onChange={(e) => onUpdateSettings({ language: e.target.value as LanguageCode })}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="ur">اردو (Urdu)</option>
          </select>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block text-sm font-medium text-slate-900 dark:text-white">
                Auto-save notes
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Persist edits directly to IndexedDB while typing.
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.autoSaveNotes}
              onChange={(e) => onUpdateSettings({ autoSaveNotes: e.target.checked })}
              className="h-4 w-4 accent-blue-600"
            />
          </label>

          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block text-sm font-medium text-slate-900 dark:text-white">
                Compact Data Studio tables
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Reduce row padding to view more spreadsheet records on screen.
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.compactTables}
              onChange={(e) => onUpdateSettings({ compactTables: e.target.checked })}
              className="h-4 w-4 accent-blue-600"
            />
          </label>
        </div>
      </section>

      {/* Local Data & Backup */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-blue-500" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Local Data Management & Backup
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400">Saved Notes</div>
            <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
              {storage?.notesCount ?? 0}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400">Chat Conversations</div>
            <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
              {storage?.conversationsCount ?? 0}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500 dark:text-slate-400">Estimated Usage</div>
            <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
              {storage?.usageBytes !== null && storage?.usageBytes !== undefined
                ? formatBytes(storage.usageBytes)
                : 'Local'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportAll}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Full Backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => handleImportAll(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Restore Backup JSON</span>
          </button>
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-300 dark:border-red-900/70 px-4 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Application Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearConfirm}
                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Erase All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Version & Updates */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Software Version & Updates
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              ARYAN AI v{APP_VERSION} · Local-First Architecture
            </p>
          </div>
          <button
            type="button"
            onClick={handleCheckUpdates}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Check for Updates</span>
          </button>
        </div>
        {updateMsg && (
          <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">{updateMsg}</p>
        )}
      </section>
    </div>
  );
};
