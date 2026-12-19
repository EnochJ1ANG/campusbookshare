"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function AskOwnerButton({ bookCopyId }: { bookCopyId: string }) {
  const router = useRouter();
  const { t, tError } = useI18n();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleOpenThread() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/messages/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookCopyId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(tError(data.error ?? "Unable to open conversation."));
        return;
      }
      router.push(`/messages?thread=${data.thread.id}`);
    } catch {
      setError(tError("Network error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={loading}
        onClick={handleOpenThread}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 disabled:opacity-60"
      >
        <MessageSquare className="h-3.5 w-3.5" />
        {loading ? t("cat.openingChat") : t("cat.askOwner")}
      </button>
      {error && <p className="text-[11px] text-rose-700">{error}</p>}
    </div>
  );
}
