import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquarePlus,
  Send,
  Trash2,
  WifiOff,
} from 'lucide-react';
import type { ChatMessage, ConversationRecord } from '../lib/types';
import {
  deleteConversationById,
  getAllConversations,
  saveConversation,
} from '../lib/db';
import { formatRelativeDate, generateId } from '../lib/utils';

interface AIAssistantProps {
  isOnline: boolean;
  onDataChange: () => void;
}

const SUGGESTED_PROMPTS = [
  'Suggest a simple workflow to clean messy CSV customer records.',
  'How should I organize project PDFs before merging them into a single report?',
  'Draft a short professional checklist for releasing a cross-platform PWA.',
];

export const AIAssistant: React.FC<AIAssistantProps> = ({ isOnline, onDataChange }) => {
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [serverAiReady, setServerAiReady] = useState<boolean | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getAllConversations().then((list) => {
      setConversations(list);
      if (list[0]) setActiveId(list[0].id);
    });
  }, []);

  const isStaticHosting = import.meta.env.VITE_STATIC_HOSTING === 'true';

  useEffect(() => {
    if (!isOnline || isStaticHosting) {
      setServerAiReady(false);
      return;
    }
    fetch('/api/health')
      .then((r) => {
        const ct = r.headers.get('content-type') || '';
        if (!r.ok || !ct.includes('application/json')) return null;
        return r.json() as Promise<{ aiAvailable?: boolean }>;
      })
      .then((data) => {
        setServerAiReady(Boolean(data?.aiAvailable));
      })
      .catch(() => {
        setServerAiReady(false);
      });
  }, [isOnline, isStaticHosting]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversations, activeId, sending]);

  const activeConv = conversations.find((c) => c.id === activeId) ?? null;

  const createConversation = async (): Promise<ConversationRecord> => {
    const now = new Date().toISOString();
    const conv: ConversationRecord = {
      id: generateId('chat'),
      title: 'New Conversation',
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveConversation(conv);
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    onDataChange();
    return conv;
  };

  const handleClearChat = async () => {
    if (!activeConv) return;
    await deleteConversationById(activeConv.id);
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== activeConv.id);
      setActiveId(next[0]?.id ?? null);
      return next;
    });
    setError(null);
    onDataChange();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  };

  const handleSend = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? input).trim();
    if (!text || sending) return;
    setError(null);
    setInput('');

    let targetConv = activeConv;
    if (!targetConv) {
      targetConv = await createConversation();
    }

    const userMsg: ChatMessage = {
      id: generateId('msg'),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };

    const withUser: ConversationRecord = {
      ...targetConv,
      title:
        targetConv.messages.length === 0
          ? text.slice(0, 44) + (text.length > 44 ? '…' : '')
          : targetConv.title,
      messages: [...targetConv.messages, userMsg],
      updatedAt: new Date().toISOString(),
    };

    setConversations((prev) =>
      [withUser, ...prev.filter((c) => c.id !== withUser.id)]
    );
    await saveConversation(withUser);
    onDataChange();

    if (!isOnline || isStaticHosting) {
      const staticReply: ChatMessage = {
        id: generateId('msg'),
        role: 'assistant',
        content: !isOnline
          ? 'You are currently offline. Online AI responses require an active internet connection and cannot be generated right now.\n\nEverything else in ARYAN AI continues to work fully offline: PDF Studio (inspect, merge, split, extract, rotate), Data Studio (CSV/Excel cleaning, validation, charts, export), File Tools (inspection, hashing, renaming, compression, supported conversions), and Notes.'
          : 'This site is running in static hosting mode (for example, GitHub Pages), where there is no backend server to process live AI requests.\n\nYour chat history stays saved locally in IndexedDB, and all core modules—PDF Studio, Data Studio, File Tools, and Notes—work completely free on your device. Connect the full-stack server (`npm run start`) to enable live server-proxied AI replies.',
        createdAt: new Date().toISOString(),
        offlineNotice: true,
      };
      const updated: ConversationRecord = {
        ...withUser,
        messages: [...withUser.messages, staticReply],
        updatedAt: new Date().toISOString(),
      };
      setConversations((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
      await saveConversation(updated);
      onDataChange();
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          history: targetConv.messages
            .filter((m) => !m.offlineNotice)
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'Live AI backend endpoint is unavailable on this static host. All local offline tools continue to work normally.'
        );
      }
      const payload = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !payload.text) {
        throw new Error(payload.error || 'Could not obtain a response from the AI service.');
      }

      const aiMsg: ChatMessage = {
        id: generateId('msg'),
        role: 'assistant',
        content: payload.text,
        createdAt: new Date().toISOString(),
      };
      const updated: ConversationRecord = {
        ...withUser,
        messages: [...withUser.messages, aiMsg],
        updatedAt: new Date().toISOString(),
      };
      setConversations((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
      await saveConversation(updated);
      onDataChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            ARYAN AI Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Optional online chat routed through the server. Conversation history stays stored locally in IndexedDB.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={createConversation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>New Chat</span>
          </button>
          {activeConv && (
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Chat</span>
            </button>
          )}
        </div>
      </div>

      {!isOnline && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <WifiOff className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Offline Mode Active.</strong> Live AI responses need an internet connection. Your saved conversations remain readable below, and PDF Studio, Data Studio, File Tools, and Notes stay fully usable offline.
          </div>
        </div>
      )}

      {isOnline && isStaticHosting && (
        <div className="rounded-xl border border-slate-300 bg-slate-100 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
          Static Hosting Mode (GitHub Pages): live online AI replies require the optional Express backend server. Your local history and all offline productivity studios remain fully active.
        </div>
      )}

      {isOnline && !isStaticHosting && serverAiReady === false && (
        <div className="rounded-xl border border-slate-300 bg-slate-100 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
          Server-side AI credentials are not attached yet. All core offline productivity modules remain completely free and functional without any external API service.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px]">
        {/* History List */}
        <div className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Local History ({conversations.length})
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {conversations.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
                No conversations saved locally yet.
              </p>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveId(conv.id)}
                  className={`block w-full p-3.5 text-left transition-colors ${
                    conv.id === activeId
                      ? 'bg-blue-50 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {conv.title}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                    {conv.messages.length} msgs · {formatRelativeDate(conv.updatedAt)}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat Pane */}
        <div className="lg:col-span-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[460px]">
            {!activeConv || activeConv.messages.length === 0 ? (
              <div className="py-10 text-center space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Ask anything about your workflow
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Requests are sent securely through the server endpoint when online. No credentials are stored in the browser or embedded in client source code.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {SUGGESTED_PROMPTS.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => handleSend(sample)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeConv.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : msg.offlineNotice
                        ? 'bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-900/50'
                        : 'bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>{msg.content}</div>
                    <div
                      className={`mt-2 flex items-center justify-between gap-4 text-[11px] ${
                        msg.role === 'user' ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      <span className="tabular-nums">{formatRelativeDate(msg.createdAt)}</span>
                      {msg.role === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-white"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Thinking...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {error && (
            <div role="alert" className="mx-5 mb-3 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="border-t border-slate-100 dark:border-slate-800 p-4 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isOnline
                  ? 'Type a message...'
                  : 'Offline mode — type a message to view offline guidance...'
              }
              disabled={sending}
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-blue-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
