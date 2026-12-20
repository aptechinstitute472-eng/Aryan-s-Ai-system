import type {
  AppSettings,
  BackupPayload,
  ConversationRecord,
  ModuleId,
  NoteRecord,
  ProcessedFileRecord,
  RecentToolRecord,
} from './types';

const DB_NAME = 'aryan-ai-db';
const DB_VERSION = 1;

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'user-settings',
  theme: 'dark',
  language: 'en',
  autoSaveNotes: true,
  compactTables: false,
  favorites: ['pdf-studio', 'data-studio', 'notes'],
  defaultNoteCategory: 'General',
  updatedAt: new Date().toISOString(),
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('notes')) {
        db.createObjectStore('notes', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('conversations')) {
        db.createObjectStore('conversations', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('recentTools')) {
        db.createObjectStore('recentTools', { keyPath: 'moduleId' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('fileHistory')) {
        db.createObjectStore('fileHistory', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open local database.'));
    };
  });
  return dbPromise;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Database request failed.'));
  });
}

async function getAll<T>(storeName: string): Promise<T[]> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  return requestToPromise(tx.objectStore(storeName).getAll() as IDBRequest<T[]>);
}

async function putItem<T>(storeName: string, value: T): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  await requestToPromise(tx.objectStore(storeName).put(value));
}

async function deleteItem(storeName: string, key: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  await requestToPromise(tx.objectStore(storeName).delete(key));
}

async function clearStore(storeName: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  await requestToPromise(tx.objectStore(storeName).clear());
}

// Settings
export async function getSettings(): Promise<AppSettings> {
  try {
    const db = await openDB();
    const tx = db.transaction('settings', 'readonly');
    const saved = await requestToPromise(
      tx.objectStore('settings').get('user-settings') as IDBRequest<AppSettings | undefined>
    );
    return saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await putItem('settings', { ...settings, id: 'user-settings', updatedAt: new Date().toISOString() });
}

// Notes
export async function getAllNotes(): Promise<NoteRecord[]> {
  const items = await getAll<NoteRecord>('notes');
  return items.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export async function saveNote(note: NoteRecord): Promise<void> {
  await putItem('notes', note);
}

export async function deleteNoteById(id: string): Promise<void> {
  await deleteItem('notes', id);
}

// Conversations
export async function getAllConversations(): Promise<ConversationRecord[]> {
  const items = await getAll<ConversationRecord>('conversations');
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveConversation(conversation: ConversationRecord): Promise<void> {
  await putItem('conversations', conversation);
}

export async function deleteConversationById(id: string): Promise<void> {
  await deleteItem('conversations', id);
}

// Recent Tools
export async function getRecentTools(): Promise<RecentToolRecord[]> {
  const items = await getAll<RecentToolRecord>('recentTools');
  return items.sort((a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt));
}

export async function trackToolUsage(moduleId: ModuleId): Promise<void> {
  if (moduleId === 'dashboard') return;
  try {
    const db = await openDB();
    const tx = db.transaction('recentTools', 'readonly');
    const existing = await requestToPromise(
      tx.objectStore('recentTools').get(moduleId) as IDBRequest<RecentToolRecord | undefined>
    );
    const next: RecentToolRecord = {
      moduleId,
      lastUsedAt: new Date().toISOString(),
      useCount: existing ? existing.useCount + 1 : 1,
    };
    await putItem('recentTools', next);
  } catch {
    // Non-fatal
  }
}

// Local File Processing History (metadata only — no file bytes uploaded or kept)
export async function getFileHistory(): Promise<ProcessedFileRecord[]> {
  const items = await getAll<ProcessedFileRecord>('fileHistory');
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
}

export async function addFileHistory(record: ProcessedFileRecord): Promise<void> {
  await putItem('fileHistory', record);
}

// Storage Info
export interface StorageBreakdown {
  notesCount: number;
  conversationsCount: number;
  fileHistoryCount: number;
  quotaBytes: number | null;
  usageBytes: number | null;
}

export async function getStorageBreakdown(): Promise<StorageBreakdown> {
  const [notes, conversations, history] = await Promise.all([
    getAllNotes().catch(() => []),
    getAllConversations().catch(() => []),
    getFileHistory().catch(() => []),
  ]);

  let quotaBytes: number | null = null;
  let usageBytes: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      quotaBytes = typeof est.quota === 'number' ? est.quota : null;
      usageBytes = typeof est.usage === 'number' ? est.usage : null;
    } catch {
      // Ignore browser restrictions
    }
  }

  return {
    notesCount: notes.length,
    conversationsCount: conversations.length,
    fileHistoryCount: history.length,
    quotaBytes,
    usageBytes,
  };
}

// Backup & Restore
export async function exportAllData(): Promise<BackupPayload> {
  const [settings, notes, conversations, recentTools] = await Promise.all([
    getSettings(),
    getAllNotes(),
    getAllConversations(),
    getRecentTools(),
  ]);
  return {
    app: 'ARYAN AI',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    settings,
    notes,
    conversations,
    recentTools,
  };
}

export async function importAllData(raw: unknown): Promise<{ notesRestored: number; chatsRestored: number }> {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Backup file must be a valid JSON object.');
  }
  const data = raw as Partial<BackupPayload>;
  if (data.app !== 'ARYAN AI' || typeof data.schemaVersion !== 'number') {
    throw new Error('Unrecognized backup format. Please select an ARYAN AI backup JSON file.');
  }

  let notesRestored = 0;
  let chatsRestored = 0;

  if (Array.isArray(data.notes)) {
    for (const note of data.notes) {
      if (note && typeof note.id === 'string' && typeof note.title === 'string' && typeof note.content === 'string') {
        await saveNote({
          id: note.id,
          title: note.title,
          content: note.content,
          category: typeof note.category === 'string' ? note.category : 'General',
          pinned: Boolean(note.pinned),
          createdAt: typeof note.createdAt === 'string' ? note.createdAt : new Date().toISOString(),
          updatedAt: typeof note.updatedAt === 'string' ? note.updatedAt : new Date().toISOString(),
        });
        notesRestored++;
      }
    }
  }

  if (Array.isArray(data.conversations)) {
    for (const conv of data.conversations) {
      if (conv && typeof conv.id === 'string' && Array.isArray(conv.messages)) {
        await saveConversation({
          id: conv.id,
          title: typeof conv.title === 'string' ? conv.title : 'Restored Chat',
          messages: conv.messages.filter(
            (m) => m && typeof m.id === 'string' && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
          ),
          createdAt: typeof conv.createdAt === 'string' ? conv.createdAt : new Date().toISOString(),
          updatedAt: typeof conv.updatedAt === 'string' ? conv.updatedAt : new Date().toISOString(),
        });
        chatsRestored++;
      }
    }
  }

  if (data.settings && typeof data.settings === 'object') {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      theme: data.settings.theme === 'light' ? 'light' : 'dark',
      language:
        data.settings.language === 'hi' || data.settings.language === 'ur' ? data.settings.language : 'en',
      autoSaveNotes: Boolean(data.settings.autoSaveNotes),
      compactTables: Boolean(data.settings.compactTables),
      favorites: Array.isArray(data.settings.favorites) ? data.settings.favorites : DEFAULT_SETTINGS.favorites,
      defaultNoteCategory:
        typeof data.settings.defaultNoteCategory === 'string' ? data.settings.defaultNoteCategory : 'General',
      id: 'user-settings',
      updatedAt: new Date().toISOString(),
    });
  }

  return { notesRestored, chatsRestored };
}

export async function clearAllData(): Promise<void> {
  await Promise.all([
    clearStore('notes'),
    clearStore('conversations'),
    clearStore('recentTools'),
    clearStore('fileHistory'),
    clearStore('settings'),
  ]);
}
