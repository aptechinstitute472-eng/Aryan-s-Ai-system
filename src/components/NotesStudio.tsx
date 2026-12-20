import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Pin,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { NoteRecord } from '../lib/types';
import { deleteNoteById, getAllNotes, saveNote } from '../lib/db';
import { downloadText, formatRelativeDate, generateId } from '../lib/utils';

interface NotesStudioProps {
  defaultCategory: string;
  autoSave: boolean;
  onDataChange: () => void;
}

const CATEGORIES = ['General', 'Work', 'Personal', 'Projects', 'Ideas', 'Reference'];

export const NotesStudio: React.FC<NotesStudioProps> = ({
  defaultCategory,
  autoSave,
  onDataChange,
}) => {
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [saveLabel, setSaveLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const loadNotes = async () => {
    try {
      const list = await getAllNotes();
      setNotes(list);
      setActiveId((prev) => (prev && list.some((n) => n.id === prev) ? prev : list[0]?.id ?? null));
    } catch {
      setError('Could not read local notes database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  const activeNote = notes.find((n) => n.id === activeId) ?? null;

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
      );
    });
  }, [notes, search, categoryFilter]);

  const handleCreate = async () => {
    const now = new Date().toISOString();
    const next: NoteRecord = {
      id: generateId('note'),
      title: 'Untitled Note',
      content: '',
      category: defaultCategory || 'General',
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    await saveNote(next);
    setNotes((prev) => [next, ...prev]);
    setActiveId(next.id);
    setSaveLabel('Created locally');
    onDataChange();
  };

  const persistNote = async (updated: NoteRecord) => {
    await saveNote(updated);
    setSaveLabel(`Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    onDataChange();
  };

  const updateActiveField = (patch: Partial<NoteRecord>) => {
    if (!activeNote) return;
    const updated: NoteRecord = {
      ...activeNote,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    setNotes((prev) =>
      prev
        .map((n) => (n.id === updated.id ? updated : n))
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        })
    );
    if (autoSave) {
      persistNote(updated).catch(() => setError('Auto-save failed.'));
    } else {
      setSaveLabel('Unsaved changes');
    }
  };

  const handleDelete = async (id: string) => {
    await deleteNoteById(id);
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      if (activeId === id) setActiveId(next[0]?.id ?? null);
      return next;
    });
    setSaveLabel('Note deleted');
    onDataChange();
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify(
      { app: 'ARYAN AI Notes', exportedAt: new Date().toISOString(), notes },
      null,
      2
    );
    downloadText(payload, 'aryan-ai-notes-backup.json', 'application/json');
    setSaveLabel('Backup downloaded');
  };

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const parsed = JSON.parse(await file.text()) as { notes?: unknown };
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.notes) ? parsed.notes : null;
      if (!list) throw new Error('Invalid notes backup file.');
      let count = 0;
      for (const item of list) {
        if (item && typeof item === 'object' && 'title' in item && 'content' in item) {
          const rec = item as Partial<NoteRecord>;
          await saveNote({
            id: typeof rec.id === 'string' ? rec.id : generateId('note'),
            title: String(rec.title),
            content: String(rec.content),
            category: typeof rec.category === 'string' ? rec.category : 'General',
            pinned: Boolean(rec.pinned),
            createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          count++;
        }
      }
      await loadNotes();
      onDataChange();
      setSaveLabel(`Imported ${count} note(s)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import notes backup.');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            ARYAN Notes
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Private, categorized local notes automatically saved in IndexedDB on your device.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => handleImportBackup(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportBackup}
            disabled={notes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Backup</span>
          </button>
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px]">
        {/* List Sidebar */}
        <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
          <div className="p-3 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                aria-label="Search notes"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-blue-500"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {['All', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    categoryFilter === cat
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {loading ? (
              <div className="p-4 text-xs text-slate-500">Loading local notes...</div>
            ) : filteredNotes.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {notes.length === 0
                  ? 'No notes yet. Click "New Note" to create your first offline note.'
                  : 'No notes match your search or category filter.'}
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isActive = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setActiveId(note.id)}
                    className={`block w-full p-4 text-left transition-colors ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {note.title || 'Untitled Note'}
                      </span>
                      {note.pinned && (
                        <Pin className="h-3.5 w-3.5 text-blue-500 shrink-0" aria-label="Pinned note" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {note.content.trim() || 'Empty note'}
                    </p>
                    <div className="mt-2 text-[11px] text-slate-400 tabular-nums">
                      {note.category} · {formatRelativeDate(note.updatedAt)}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Editor */}
        <div className="lg:col-span-8 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
          {!activeNote ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Select or create a note
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Everything stays stored locally in your browser or desktop app database.
              </p>
              <button
                type="button"
                onClick={handleCreate}
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create First Note</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <select
                    aria-label="Note category"
                    value={activeNote.category}
                    onChange={(e) => updateActiveField({ category: e.target.value })}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {saveLabel || (autoSave ? 'Auto-save enabled' : 'Manual save')}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-100 dark:bg-slate-900 mr-1">
                    <button
                      type="button"
                      onClick={() => setPreviewMode(false)}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        !previewMode
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1A2540] dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode(true)}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        previewMode
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1A2540] dark:text-white'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                  {!autoSave && (
                    <button
                      type="button"
                      onClick={() => persistNote(activeNote)}
                      className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Save
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateActiveField({ pinned: !activeNote.pinned })}
                    aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                    className={`rounded-md p-1.5 transition-colors ${
                      activeNote.pinned
                        ? 'text-blue-600 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-400'
                        : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(activeNote.id)}
                    aria-label="Delete note"
                    className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col flex-1 p-5 gap-3">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => updateActiveField({ title: e.target.value })}
                  placeholder="Note title..."
                  className="w-full bg-transparent text-xl font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                {previewMode ? (
                  <div className="flex-1 overflow-y-auto min-h-[340px] space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {activeNote.content.trim() === '' ? (
                      <p className="text-slate-400 italic">Nothing to preview yet.</p>
                    ) : (
                      activeNote.content.split(/\r?\n/).map((line, i) => {
                        if (line.startsWith('### ')) {
                          return <h4 key={i} className="text-base font-semibold text-slate-900 dark:text-white pt-1">{line.slice(4)}</h4>;
                        }
                        if (line.startsWith('## ')) {
                          return <h3 key={i} className="text-lg font-semibold text-slate-900 dark:text-white pt-2">{line.slice(3)}</h3>;
                        }
                        if (line.startsWith('# ')) {
                          return <h2 key={i} className="text-xl font-bold text-slate-900 dark:text-white pt-2">{line.slice(2)}</h2>;
                        }
                        if (line.startsWith('- ') || line.startsWith('* ')) {
                          return <div key={i} className="flex gap-2 pl-2"><span aria-hidden="true">•</span><span>{line.slice(2)}</span></div>;
                        }
                        if (line.trim() === '') return <div key={i} className="h-2" />;
                        return <p key={i}>{line}</p>;
                      })
                    )}
                  </div>
                ) : (
                  <textarea
                    value={activeNote.content}
                    onChange={(e) => updateActiveField({ content: e.target.value })}
                    placeholder="Write your notes here (supports #, ##, ### headings and - bullet lists). Everything saves locally..."
                    className="flex-1 w-full resize-none bg-transparent text-sm leading-relaxed text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none min-h-[340px]"
                  />
                )}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 tabular-nums flex items-center justify-between">
                  <span>
                    {activeNote.content.trim()
                      ? `${activeNote.content.trim().split(/\s+/).length} words · ${activeNote.content.length} characters`
                      : '0 words'}
                  </span>
                  <span>Updated {formatRelativeDate(activeNote.updatedAt)}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
