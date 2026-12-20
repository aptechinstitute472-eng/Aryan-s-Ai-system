import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Menu, WifiOff } from 'lucide-react';
import type { AppSettings, ModuleId, RecentToolRecord } from './lib/types';
import {
  DEFAULT_SETTINGS,
  getRecentTools,
  getSettings,
  saveSettings,
  trackToolUsage,
} from './lib/db';
import { getModuleById } from './lib/registry';
import { TRANSLATIONS } from './lib/i18n';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { PWAInstallButton } from './components/PWAInstallButton';

// Lazy-load heavier studios so memory footprint stays small on 4 GB RAM devices
const PdfStudio = lazy(() =>
  import('./components/PdfStudio').then((m) => ({ default: m.PdfStudio }))
);
const DataStudio = lazy(() =>
  import('./components/DataStudio').then((m) => ({ default: m.DataStudio }))
);
const FileTools = lazy(() =>
  import('./components/FileTools').then((m) => ({ default: m.FileTools }))
);
const NotesStudio = lazy(() =>
  import('./components/NotesStudio').then((m) => ({ default: m.NotesStudio }))
);
const AIAssistant = lazy(() =>
  import('./components/AIAssistant').then((m) => ({ default: m.AIAssistant }))
);
const DownloadCenterView = lazy(() =>
  import('./components/DownloadCenterView').then((m) => ({ default: m.DownloadCenterView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const DocsAndPrivacyView = lazy(() =>
  import('./components/DocsAndPrivacyView').then((m) => ({ default: m.DocsAndPrivacyView }))
);

function ModuleFallback() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading module">
      <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="h-4 w-80 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="h-64 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [recentTools, setRecentTools] = useState<RecentToolRecord[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dataRevision, setDataRevision] = useState(0);

  // Hydrate persisted IndexedDB preferences & recent activity
  useEffect(() => {
    Promise.all([getSettings(), getRecentTools()]).then(([saved, recent]) => {
      setSettings(saved);
      setRecentTools(recent);
    });
  }, []);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.dir = settings.language === 'ur' ? 'rtl' : 'ltr';
    root.lang = settings.language;
  }, [settings.theme, settings.language]);

  const handleSelectModule = (id: ModuleId) => {
    setActiveModule(id);
    if (id !== 'dashboard') {
      trackToolUsage(id).then(() => getRecentTools().then(setRecentTools));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next: AppSettings = { ...prev, ...patch, updatedAt: new Date().toISOString() };
      saveSettings(next).catch(() => {});
      return next;
    });
  };

  const handleToggleFavorite = (id: ModuleId) => {
    const exists = settings.favorites.includes(id);
    const nextFavs = exists
      ? settings.favorites.filter((f) => f !== id)
      : [...settings.favorites, id];
    handleUpdateSettings({ favorites: nextFavs });
  };

  const handleDataChange = () => {
    setDataRevision((n) => n + 1);
  };

  const handleDataCleared = () => {
    getSettings().then(setSettings);
    getRecentTools().then(setRecentTools);
    setDataRevision((n) => n + 1);
  };

  const currentMod = getModuleById(activeModule);
  const t = TRANSLATIONS[settings.language];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#0B1220] dark:text-slate-100">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={handleSelectModule}
        favorites={settings.favorites}
        theme={settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
        language={settings.language}
        isOnline={isOnline}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              <span>ARYAN AI</span>
              <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-700">/</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {currentMod?.shortName ?? 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton label={t.installApp} />
            <button
              type="button"
              onClick={() => handleSelectModule('download-center')}
              className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              {t.downloadCenter}
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Suspense fallback={<ModuleFallback />}>
            {activeModule === 'dashboard' && (
              <DashboardView
                onOpenModule={handleSelectModule}
                favorites={settings.favorites}
                onToggleFavorite={handleToggleFavorite}
                recentTools={recentTools}
                isOnline={isOnline}
                language={settings.language}
                dataRevision={dataRevision}
              />
            )}
            {activeModule === 'pdf-studio' && <PdfStudio onDataChange={handleDataChange} />}
            {activeModule === 'data-studio' && (
              <DataStudio compactTables={settings.compactTables} onDataChange={handleDataChange} />
            )}
            {activeModule === 'file-tools' && <FileTools onDataChange={handleDataChange} />}
            {activeModule === 'notes' && (
              <NotesStudio
                defaultCategory={settings.defaultNoteCategory}
                autoSave={settings.autoSaveNotes}
                onDataChange={handleDataChange}
              />
            )}
            {activeModule === 'ai-assistant' && (
              <AIAssistant isOnline={isOnline} onDataChange={handleDataChange} />
            )}
            {activeModule === 'download-center' && (
              <DownloadCenterView onOpenDocs={() => handleSelectModule('docs')} />
            )}
            {activeModule === 'settings' && (
              <SettingsView
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onDataCleared={handleDataCleared}
                isOnline={isOnline}
                dataRevision={dataRevision}
              />
            )}
            {activeModule === 'docs' && <DocsAndPrivacyView />}
          </Suspense>
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>ARYAN AI · Build once. Improve continuously. Give users freedom.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleSelectModule('docs')}
              className="hover:text-slate-800 dark:hover:text-slate-200"
            >
              Privacy & Docs
            </button>
            <button
              type="button"
              onClick={() => handleSelectModule('download-center')}
              className="hover:text-slate-800 dark:hover:text-slate-200"
            >
              Downloads
            </button>
          </div>
        </footer>
      </div>

      {/* Real Offline Indicator */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Offline Mode — Local tools & IndexedDB active</span>
        </div>
      )}
    </div>
  );
}
