"use client";

import { useEffect } from "react";
import { LevelBadge } from "@/components/level-badge";
import { formatFull } from "@/lib/time";
import type { LogEntry } from "@/lib/types";

export function LogDetail({
  log,
  onClose,
}: {
  log: LogEntry | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!log) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [log, onClose]);

  if (!log) {
    return null;
  }

  const metadata = JSON.stringify(log.metadata ?? {}, null, 2);

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-stone-950/60">
      <button
        type="button"
        aria-label="Close log details"
        className="h-full flex-1"
        onClick={onClose}
      />
      <aside className="flex h-full w-full max-w-lg flex-col border-l border-stone-800 bg-stone-950 shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-stone-800 px-5 py-4">
          <div className="min-w-0">
            <div className="mb-2">
              <LevelBadge level={log.level} />
            </div>
            <h2 className="font-mono text-sm leading-6 text-stone-100">{log.message}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-stone-400 hover:bg-stone-900 hover:text-stone-100"
          >
            Close
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <dl className="grid grid-cols-1 gap-4 text-sm">
            <Detail label="Service" value={log.service} />
            <Detail label="Timestamp" value={formatFull(log.timestamp)} />
            <Detail label="Received" value={formatFull(log.receivedAt)} />
            <Detail label="ID" value={log.id} />
          </dl>
          <div className="mt-6">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-500">
              Metadata
            </p>
            <pre className="overflow-x-auto rounded-lg border border-stone-800 bg-stone-900 p-3 font-mono text-xs leading-5 text-lime-100/90">
              {metadata}
            </pre>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className="mt-1 break-all font-mono text-stone-200">{value}</dd>
    </div>
  );
}
