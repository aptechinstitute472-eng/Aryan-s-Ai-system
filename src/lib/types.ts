export type ModuleId =
  | 'dashboard'
  | 'pdf-studio'
  | 'data-studio'
  | 'file-tools'
  | 'notes'
  | 'ai-assistant'
  | 'download-center'
  | 'settings'
  | 'docs';

export type FutureModuleId =
  | 'coding-studio'
  | 'photo-studio'
  | 'video-studio'
  | 'business-manager'
  | 'cricket-manager'
  | 'advanced-data-analyst';

export type ThemeMode = 'dark' | 'light';
export type LanguageCode = 'en' | 'hi' | 'ur';

export interface AppModuleDefinition {
  id: ModuleId;
  name: string;
  shortName: string;
  description: string;
  category: 'Core Tool' | 'Platform' | 'System';
  offlineCapable: boolean;
  iconName: string;
}

export interface FutureModuleDefinition {
  id: FutureModuleId;
  name: string;
  description: string;
  targetArea: string;
  status: 'Planned';
}

export interface NoteRecord {
  id: string;
  title: string;
  content: string;
  category: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  offlineNotice?: boolean;
}

export interface ConversationRecord {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface RecentToolRecord {
  moduleId: ModuleId;
  lastUsedAt: string;
  useCount: number;
}

export interface ProcessedFileRecord {
  id: string;
  name: string;
  module: ModuleId;
  action: string;
  sizeBytes: number;
  createdAt: string;
}

export interface AppSettings {
  id: 'user-settings';
  theme: ThemeMode;
  language: LanguageCode;
  autoSaveNotes: boolean;
  compactTables: boolean;
  favorites: ModuleId[];
  defaultNoteCategory: string;
  updatedAt: string;
}

export interface BackupPayload {
  app: 'ARYAN AI';
  schemaVersion: number;
  exportedAt: string;
  settings: AppSettings | null;
  notes: NoteRecord[];
  conversations: ConversationRecord[];
  recentTools: RecentToolRecord[];
}
