import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Download,
  FileText,
  FolderArchive,
  HardDrive,
  MessageSquareText,
  NotebookPen,
  Settings,
  Star,
  Table2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { LanguageCode, ModuleId, RecentToolRecord } from '../lib/types';
import { APP_VERSION, CORE_MODULES, FUTURE_MODULES, getModuleById } from '../lib/registry';
import { getStorageBreakdown, type StorageBreakdown } from '../lib/db';
import { formatBytes, formatRelativeDate } from '../lib/utils';
import { TRANSLATIONS } from '../lib/i18n';
import { PWAInstallButton } from './PWAInstallButton';
import heroImg from '../assets/images/aryan_workspace_hero_1797797106153.jpg';

interface DashboardViewProps {
  onOpenModule: (id: ModuleId) => void;
  favorites: ModuleId[];
  onToggleFavorite: (id: ModuleId) => void;
  recentTools: RecentToolRecord[];
  isOnline: boolean;
  language: LanguageCode;
  dataRevision: number;
}

const HERO_IMAGE = heroImg;

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  FileText,
  Table2,
  FolderArchive,
  NotebookPen,
  MessageSquareText,
  Download,
  Settings,
  BookOpen,
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenModule,
  favorites,
  onToggleFavorite,
  recentTools,
  isOnline,
  language,
  dataRevision,
}) => {
  const t = TRANSLATIONS[language];
  const [storage, setStorage] = useState<StorageBreakdown | null>(null);
  const [heroError, setHeroError] = useState(false);

  useEffect(() => {
    let active = true;
    getStorageBreakdown().then((res) => {
      if (active) setStorage(res);
    });
    return () => {
      active = false;
    };
  }, [dataRevision]);

  const coreTools = CORE_MODULES.filter((m) => m.category === 'Core Tool');
  const favoriteModules = favorites
    .map((id) => getModuleById(id))
    .filter((m): m is NonNullable<typeof m> => m !== undefined && m.id !== 'dashboard');

  const usagePercent =
    storage && storage.usageBytes !== null && storage.quotaBytes && storage.quotaBytes > 0
      ? Math.min(100, (storage.usageBytes / storage.quotaBytes) * 100)
      : 0;

  return (
    <div className="space-y-8 animate-view-enter">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B1220] text-white">
        {!heroError ? (
          <img
            src={HERO_IMAGE}
            alt="ARYAN AI modular computing workspace architecture"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#0B1220] via-[#111E38] to-[#0F172A]"
            aria-hidden="true"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0B1220]/95 via-[#0B1220]/80 to-[#0B1220]/45"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-3xl">
          <div className="text-xs font-medium text-blue-300">
            ARYAN AI Ecosystem · Version {APP_VERSION} · Local-First Architecture
          </div>
          <h1 className="mt-3 text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            {t.welcomeTitle}
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-300 max-w-2xl">
            {t.welcomeSubtitle}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenModule('pdf-studio')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open PDF Studio</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('download-center')}
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.downloadCenter}</span>
            </button>
            <a
              href={`${import.meta.env.BASE_URL}ARYAN-AI-Source.zip`}
              download="ARYAN-AI-Source.zip"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download ZIP</span>
            </a>
            <PWAInstallButton label={t.installApp} variant="subtle" />
          </div>
        </div>
      </section>

      {/* Quick Status Strip (flat single-elevation row) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Connectivity</span>
            {isOnline ? (
              <Wifi className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            ) : (
              <WifiOff className="h-4 w-4 text-amber-500" aria-hidden="true" />
            )}
          </div>
          <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
            {isOnline ? t.online : t.offline}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isOnline ? 'All core & online tools ready' : 'Local tools remain active offline'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.localStorage}</span>
            <HardDrive className="h-4 w-4 text-blue-500" aria-hidden="true" />
          </div>
          <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
            {storage?.usageBytes !== null && storage?.usageBytes !== undefined
              ? formatBytes(storage.usageBytes)
              : 'IndexedDB Ready'}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${Math.max(usagePercent, storage?.notesCount ? 4 : 1)}%` }}
            />
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {storage
              ? `${storage.notesCount} notes · ${storage.conversationsCount} chats · ${storage.fileHistoryCount} processed`
              : 'Reading local database...'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Core Modules</div>
          <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
            {coreTools.length} Modules
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            4 offline-first · 1 optional online AI
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Software Version</div>
          <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-white tabular-nums font-mono">
            v{APP_VERSION}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Free core · Zero mandatory subscription
          </div>
        </div>
      </section>

      {/* Core Modules Grid */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t.coreTools}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select a module to start working privately on your device.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {coreTools.map((mod) => {
            const Icon = ICON_MAP[mod.iconName] || FileText;
            const isFav = favorites.includes(mod.id);
            return (
              <div
                key={mod.id}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 transition-colors hover:border-blue-500/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(mod.id)}
                      aria-label={isFav ? `Remove ${mod.name} from favorites` : `Add ${mod.name} to favorites`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400 transition-colors"
                    >
                      <Star
                        className={`h-4 w-4 ${isFav ? 'text-blue-500 fill-blue-500' : ''}`}
                      />
                    </button>
                  </div>

                  <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    {mod.offlineCapable ? 'Offline capable · Local processing' : 'Online service · Local history'}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                    {mod.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onOpenModule(mod.id)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    <span>Open {mod.shortName}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Used & Favorites + Quick Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.recentlyUsed}</h2>
          {recentTools.length === 0 ? (
            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              No tools opened yet. Launch PDF Studio, Data Studio, File Tools, or Notes to track your recent workflow locally.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentTools.slice(0, 5).map((item) => {
                const mod = getModuleById(item.moduleId);
                if (!mod) return null;
                return (
                  <li key={item.moduleId} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenModule(mod.id)}
                      className="text-sm font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400 truncate text-left"
                    >
                      {mod.name}
                    </button>
                    <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {formatRelativeDate(item.lastUsedAt)} · {item.useCount}×
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.favorites}</h2>
          {favoriteModules.length === 0 ? (
            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Click the star button on any software module card above to pin it here for instant access.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
              {favoriteModules.map((mod) => (
                <li key={mod.id} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenModule(mod.id)}
                    className="text-sm font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400 truncate text-left"
                  >
                    {mod.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(mod.id)}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap"
                  >
                    Unpin
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.quickActions}</h2>
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={() => onOpenModule('notes')}
              className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60 transition-colors"
            >
              <span>Create a local note</span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('data-studio')}
              className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60 transition-colors"
            >
              <span>Clean a CSV or Excel sheet</span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('settings')}
              className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60 transition-colors"
            >
              <span>Export backup or manage data</span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('docs')}
              className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60 transition-colors"
            >
              <span>Documentation & privacy policy</span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Future Expansion Architecture (explicitly marked Planned) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.futureRoadmap}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Reserved modular integration slots in the registry. These future products are not active in v{APP_VERSION}.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            6 Reserved Modules
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
          {FUTURE_MODULES.map((item) => (
            <div key={item.id} className="py-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {item.targetArea} · {item.status}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {item.name}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
