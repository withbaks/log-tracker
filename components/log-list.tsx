"use client";

import { LevelBadge } from "@/components/level-badge";
import { formatClock } from "@/lib/time";
import type { LogEntry } from "@/lib/types";

export function LogList({
  logs,
  selectedId,
  onSelect,
}: {
  logs: LogEntry[];
  selectedId: string | null;
  onSelect: (log: LogEntry) => void;
}) {
  return (
    <ul className="divide-y divide-stone-800/80">
      {logs.map((log) => {
        const selected = log.id === selectedId;
        return (
          <li key={log.id}>
            <button
              type="button"
              onClick={() => onSelect(log)}
              className={`grid w-full grid-cols-[auto_minmax(0,1fr)] gap-3 px-3 py-3 text-left transition sm:grid-cols-[7.5rem_auto_5.5rem_minmax(0,1fr)] ${
                selected ? "bg-lime-300/8" : "hover:bg-stone-900/80"
              }`}
            >
              <span className="font-mono text-[11px] text-stone-500 sm:self-center">
                {formatClock(log.timestamp)}
              </span>
              <span className="sm:self-center">
                <LevelBadge level={log.level} />
              </span>
              <span className="hidden truncate font-mono text-[11px] text-stone-400 sm:block sm:self-center">
                {log.service}
              </span>
              <span className="col-span-2 min-w-0 sm:col-span-1">
                <span className="block truncate font-mono text-sm text-stone-100">
                  {log.message}
                </span>
                <span className="mt-1 block font-mono text-[11px] text-stone-500 sm:hidden">
                  {log.service}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function LogListSkeleton() {
  return (
    <div className="divide-y divide-stone-800/80">
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="flex gap-3 px-3 py-3">
          <div className="h-4 w-20 animate-pulse rounded bg-stone-800" />
          <div className="h-4 w-12 animate-pulse rounded bg-stone-800" />
          <div className="h-4 flex-1 animate-pulse rounded bg-stone-800" />
        </div>
      ))}
    </div>
  );
}
