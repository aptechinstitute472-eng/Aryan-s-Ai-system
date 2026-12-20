import type { AppModuleDefinition, FutureModuleDefinition } from './types';

export const APP_VERSION = '1.0.0';
export const APP_NAME = 'ARYAN AI';
export const APP_TAGLINE = 'Your Intelligence. Your Tools. Your Freedom.';

export const CORE_MODULES: AppModuleDefinition[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    shortName: 'Dashboard',
    description: 'Overview of tools, recent activity, storage, and quick actions.',
    category: 'Platform',
    offlineCapable: true,
    iconName: 'LayoutDashboard',
  },
  {
    id: 'pdf-studio',
    name: 'ARYAN PDF Studio',
    shortName: 'PDF Studio',
    description: 'Inspect, merge, split, extract, and rotate PDF documents privately on-device.',
    category: 'Core Tool',
    offlineCapable: true,
    iconName: 'FileText',
  },
  {
    id: 'data-studio',
    name: 'ARYAN Data Studio',
    shortName: 'Data Studio',
    description: 'Import CSV/Excel, clean whitespace, find duplicates, validate, chart, and export.',
    category: 'Core Tool',
    offlineCapable: true,
    iconName: 'Table2',
  },
  {
    id: 'file-tools',
    name: 'ARYAN File Tools',
    shortName: 'File Tools',
    description: 'Inspect metadata & SHA-256 hashes, batch rename, convert supported formats, and zip.',
    category: 'Core Tool',
    offlineCapable: true,
    iconName: 'FolderArchive',
  },
  {
    id: 'notes',
    name: 'ARYAN Notes',
    shortName: 'Notes',
    description: 'Create, categorize, search, auto-save, and back up local notes in IndexedDB.',
    category: 'Core Tool',
    offlineCapable: true,
    iconName: 'NotebookPen',
  },
  {
    id: 'ai-assistant',
    name: 'ARYAN AI Assistant',
    shortName: 'AI Assistant',
    description: 'Optional online AI chat via server-side Gemini proxy with local history.',
    category: 'Core Tool',
    offlineCapable: false,
    iconName: 'MessageSquareText',
  },
  {
    id: 'download-center',
    name: 'Download Center',
    shortName: 'Downloads',
    description: 'Install guides, Windows EXE / Android APK build status, PWA setup, and releases.',
    category: 'Platform',
    offlineCapable: true,
    iconName: 'Download',
  },
  {
    id: 'settings',
    name: 'Settings',
    shortName: 'Settings',
    description: 'Theme, language, backup/restore, local data controls, and version info.',
    category: 'System',
    offlineCapable: true,
    iconName: 'Settings',
  },
  {
    id: 'docs',
    name: 'Help & Privacy',
    shortName: 'Help & Docs',
    description: 'Documentation, privacy policy, security model, troubleshooting, and roadmap.',
    category: 'System',
    offlineCapable: true,
    iconName: 'BookOpen',
  },
];

/**
 * Reserved expansion slots for modular future products.
 * Rendered strictly as roadmap architecture—never disguised as active tools.
 */
export const FUTURE_MODULES: FutureModuleDefinition[] = [
  {
    id: 'coding-studio',
    name: 'ARYAN AI Coding Studio',
    description: 'Lightweight local code workspace, snippet vault, and structured diff tools.',
    targetArea: 'Developer Tools',
    status: 'Planned',
  },
  {
    id: 'photo-studio',
    name: 'ARYAN AI Photo Studio',
    description: 'Client-side batch image editing, cropping, color adjustments, and filters.',
    targetArea: 'Creative Media',
    status: 'Planned',
  },
  {
    id: 'video-studio',
    name: 'ARYAN AI Video Studio',
    description: 'Frame extraction, subtitle timing, and browser-safe media packaging utilities.',
    targetArea: 'Creative Media',
    status: 'Planned',
  },
  {
    id: 'business-manager',
    name: 'ARYAN AI Business Manager',
    description: 'Offline invoice builder, expense ledger, and simple cashflow summaries.',
    targetArea: 'Operations',
    status: 'Planned',
  },
  {
    id: 'cricket-manager',
    name: 'ARYAN AI Cricket Manager',
    description: 'Local match scorecard tracker, tournament brackets, and player statistics.',
    targetArea: 'Sports Analytics',
    status: 'Planned',
  },
  {
    id: 'advanced-data-analyst',
    name: 'ARYAN AI Advanced Data Analyst',
    description: 'Pivot builder, multi-sheet joins, and automated anomaly reporting.',
    targetArea: 'Analytics',
    status: 'Planned',
  },
];

export function getModuleById(id: string): AppModuleDefinition | undefined {
  return CORE_MODULES.find((m) => m.id === id);
}
