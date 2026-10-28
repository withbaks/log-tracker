"use client";

import { useEffect } from "react";
import { LevelBadge } from "@/components/level-badge";
import { Button } from "@/components/ui/button";
import { formatFull } from "@/lib/time";
import { serviceInitial, serviceMarkClass } from "@/lib/service-mark";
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
    <div className="fixed inset-0 z-50 flex items-stretch justify-end">
      <button
        type="button"
        aria-label="Close log details"
        className="absolute inset-0 bg-foreground/20 backdrop-blur-sm"
        onClick={onClose}
      />
      <aside className="glass-panel relative z-10 flex h-full w-full max-w-md flex-col overflow-hidden rounded-none border-y-0 border-r-0 sm:rounded-l-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2">
              <LevelBadge level={log.level} />
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-semibold ${serviceMarkClass(log.service)}`}
                >
                  {serviceInitial(log.service)}
                </span>
                {log.service}
              </span>
            </div>
            <h2 className="text-[15px] leading-6 font-medium text-foreground">{log.message}</h2>
          </div>
          <Button type="button" variant="ghost" size="xs" onClick={onClose}>
            Close
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <dl className="grid grid-cols-1 gap-4 text-sm">
            <Detail label="Timestamp" value={formatFull(log.timestamp)} />
            <Detail label="Received" value={formatFull(log.receivedAt)} />
            <Detail label="ID" value={log.id} />
          </dl>
          <div className="mt-6">
            <p className="mb-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Metadata
            </p>
            <pre className="overflow-x-auto rounded-md bg-well p-4 font-mono text-xs leading-5 text-foreground">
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
      <dt className="text-[11px] tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 break-all font-mono text-sm text-foreground">{value}</dd>
    </div>
  );
}
