"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Info,
  MessageSquare,
  Send,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface ThreadParticipant {
  id: string;
  name: string;
  role: "STUDENT" | "ADMIN";
  matricNo: string;
}

export interface MessageThreadSummary {
  id: string;
  subject: string;
  updatedAt: string;
  bookCopy: { id: string; copyId: string; title: string; status: string } | null;
  loan: { id: string; status: string } | null;
  participantA: ThreadParticipant;
  participantB: ThreadParticipant;
  latestMessage: {
    id: string;
    body: string;
    senderId: string;
    isRead: boolean;
    createdAt: string;
  } | null;
  unreadCount: number;
}

export interface DirectMessageRow {
  id: string;
  threadId: string;
  senderId: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  sender: ThreadParticipant;
}

export function MessagesClient({
  currentUserId,
  initialThreads,
  initialSelectedThreadId,
}: {
  currentUserId: string;
  initialThreads: MessageThreadSummary[];
  initialSelectedThreadId: string | null;
}) {
  const { t, tRole, tError, fmtDateTime } = useI18n();
  const [threads, setThreads] = useState<MessageThreadSummary[]>(initialThreads);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedThreadId ?? initialThreads[0]?.id ?? null
  );
  const [messages, setMessages] = useState<DirectMessageRow[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedThread = threads.find((th) => th.id === selectedId) ?? null;

  function otherParticipant(th: MessageThreadSummary): ThreadParticipant {
    return th.participantA.id === currentUserId ? th.participantB : th.participantA;
  }

  async function loadThread(threadId: string) {
    setLoadingThread(true);
    setError(null);
    let previousUnread = 0;
    setThreads((prev) =>
      prev.map((th) => {
        if (th.id === threadId) {
          previousUnread = th.unreadCount;
          return { ...th, unreadCount: 0 };
        }
        return th;
      })
    );
    try {
      const res = await fetch(`/api/messages/threads/${threadId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        if (previousUnread > 0) {
          setThreads((prev) =>
            prev.map((th) =>
              th.id === threadId ? { ...th, unreadCount: previousUnread } : th
            )
          );
        }
        setError(tError(data.error ?? "Unable to load conversation."));
        setMessages([]);
        return;
      }
      setMessages(data.messages ?? []);
      window.dispatchEvent(new Event("campusbookshare:unread-updated"));
    } catch {
      if (previousUnread > 0) {
        setThreads((prev) =>
          prev.map((th) =>
            th.id === threadId ? { ...th, unreadCount: previousUnread } : th
          )
        );
      }
      setError(tError("Network error"));
    } finally {
      setLoadingThread(false);
    }
  }

  useEffect(() => {
    if (selectedId) {
      void loadThread(selectedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !draft.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/messages/threads/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(tError(data.error ?? "Unable to send message."));
        return;
      }
      const newMsg = data.message as DirectMessageRow;
      setMessages((prev) => [...prev, newMsg]);
      setThreads((prev) =>
        prev
          .map((th) =>
            th.id === selectedId
              ? {
                  ...th,
                  updatedAt: newMsg.createdAt,
                  latestMessage: {
                    id: newMsg.id,
                    body: newMsg.body,
                    senderId: newMsg.senderId,
                    isRead: newMsg.isRead,
                    createdAt: newMsg.createdAt,
                  },
                }
              : th
          )
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      );
      setDraft("");
      window.dispatchEvent(new Event("campusbookshare:unread-updated"));
    } catch {
      setError(tError("Network error"));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left: Conversation List */}
      <aside className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-4 overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h3 className="text-sm font-semibold text-slate-900">
            {t("msg.conversations")} ({threads.length})
          </h3>
        </div>
        {threads.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-slate-500">
            {t("msg.noConversations")}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {threads.map((th) => {
              const other = otherParticipant(th);
              const active = th.id === selectedId;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setSelectedId(th.id)}
                  className={`flex w-full flex-col gap-1 px-4 py-3.5 text-left transition ${
                    active ? "bg-emerald-50" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate text-xs font-bold text-slate-900">
                        {other.name}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          other.role === "ADMIN"
                            ? "bg-teal-600 text-white"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {tRole(other.role)}
                      </span>
                    </div>
                    {th.unreadCount > 0 && (
                      <span className="inline-flex min-w-[18px] shrink-0 items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {th.unreadCount}
                      </span>
                    )}
                  </div>

                  {th.bookCopy && (
                    <p className="truncate font-mono text-[10px] font-semibold text-emerald-700">
                      {th.bookCopy.copyId} · {th.bookCopy.title}
                    </p>
                  )}
                  <p className="line-clamp-1 text-[11px] text-slate-500">
                    {th.latestMessage ? th.latestMessage.body : th.subject}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </aside>

      {/* Right: Active Chat Thread */}
      <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-8 min-h-[480px]">
        {/* Mandatory Privacy & Policy Guardrail Banner */}
        <div className="flex items-start gap-2.5 border-b border-teal-200 bg-teal-50/80 px-4 py-3 text-xs text-teal-900 rounded-t-xl">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
          <p className="leading-relaxed">{t("msg.guardrail")}</p>
        </div>

        {!selectedThread ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-xs text-slate-500">
            <MessageSquare className="h-8 w-8 text-slate-300" />
            <p>{t("msg.selectThread")}</p>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {selectedThread.subject}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {otherParticipant(selectedThread).name} ({tRole(otherParticipant(selectedThread).role)}) ·{" "}
                  {selectedThread.participantA.matricNo} /{" "}
                  {selectedThread.participantB.matricNo}
                </p>
              </div>
              {selectedThread.bookCopy && (
                <Link
                  href={`/catalogue/${selectedThread.bookCopy.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {selectedThread.bookCopy.copyId}
                </Link>
              )}
            </div>

            {error && (
              <div className="m-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Message Feed */}
            <div className="flex-1 space-y-3 overflow-y-auto p-5 max-h-[400px]">
              {loadingThread ? (
                <p className="py-6 text-center text-xs text-slate-400">{t("common.loading")}</p>
              ) : messages.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  {t("msg.noMessagesYet")}
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === currentUserId;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-xs ${
                          mine
                            ? "bg-emerald-600 text-white rounded-br-sm"
                            : "bg-slate-100 text-slate-800 rounded-bl-sm"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.body}</p>
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-slate-400">
                        {mine ? m.sender.name : `${m.sender.name} (${tRole(m.sender.role)})`} ·{" "}
                        {fmtDateTime(m.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Reply Form */}
            <form
              onSubmit={handleSend}
              className="flex items-end gap-2 border-t border-slate-200 p-4"
            >
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend(e);
                  }
                }}
                placeholder={t("msg.placeholder")}
                className="flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? t("msg.sending") : t("msg.send")}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
