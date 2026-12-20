import React from 'react';
import {
  BookOpen,
  Download,
  FileText,
  FolderArchive,
  LayoutDashboard,
  MessageSquareText,
  Moon,
  NotebookPen,
  Settings,
  Star,
  Sun,
  Table2,
  X,
} from 'lucide-react';
import type { LanguageCode, ModuleId, ThemeMode } from '../lib/types';
import { TRANSLATIONS } from '../lib/i18n';
import { APP_VERSION } from '../lib/registry';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  favorites: ModuleId[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  language: LanguageCode;
  isOnline: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: ModuleId; labelKey: keyof typeof TRANSLATIONS.en; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    heading: 'Workspace',
    items: [
      { id: 'dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
      { id: 'pdf-studio', labelKey: 'pdfStudio', icon: FileText },
      { id: 'data-studio', labelKey: 'dataStudio', icon: Table2 },
      { id: 'file-tools', labelKey: 'fileTools', icon: FolderArchive },
      { id: 'notes', labelKey: 'notes', icon: NotebookPen },
      { id: 'ai-assistant', labelKey: 'aiAssistant', icon: MessageSquareText },
    ],
  },
  {
    heading: 'Distribution & System',
    items: [
      { id: 'download-center', labelKey: 'downloadCenter', icon: Download },
      { id: 'settings', labelKey: 'settings', icon: Settings },
      { id: 'docs', labelKey: 'helpDocs', icon: BookOpen },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  favorites,
  theme,
  onToggleTheme,
  language,
  isOnline,
  mobileOpen,
  onCloseMobile,
}) => {
  const t = TRANSLATIONS[language];

  const handleSelect = (id: ModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white text-slate-800 dark:bg-[#0E1628] dark:text-slate-200 border-r border-slate-200 dark:border-slate-800/80">
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-blue-500 rounded-md"
          >
            <BrandLogo size={30} />
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              ARYAN AI
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 space-y-6 px-3" aria-label="Primary navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <div className="px-3 mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {group.heading}
              </div>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  const isFav = favorites.includes(item.id) && item.id !== 'dashboard';
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{t[item.labelKey]}</span>
                        </span>
                        {isFav && (
                          <Star
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive ? 'text-blue-100 fill-blue-100' : 'text-blue-500 fill-blue-500'
                            }`}
                            aria-label="Favorite module"
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800/80 p-4 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-2">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                isOnline ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              aria-hidden="true"
            />
            <span>{isOnline ? t.online : t.offline}</span>
          </span>
          <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-500">
            v{APP_VERSION}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Switch to Light Theme</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Switch to Dark Theme</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
};
