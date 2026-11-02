"use client";

import { LevelBadge } from "@/components/level-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatClock } from "@/lib/time";
import { serviceInitial, serviceMarkClass } from "@/lib/service-mark";
import type { LogEntry } from "@/lib/types";
import { cn } from "cn";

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
    <section className="glass-panel overflow-hidden rounded-xl">
      <div className="divide-y divide-hairline sm:hidden">
        {logs.map((log) => {
          const selected = log.id === selectedId;
          return (
            <button
              key={log.id}
              type="button"
              onClick={() => onSelect(log)}
              className={cn(
                "w-full px-3 py-3 text-left",
                selected ? "bg-highlight" : "hover:bg-secondary/70",
              )}
            >
              <div className="flex items-center gap-2">
                <LevelBadge level={log.level} />
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                  {log.message}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[13px] text-muted-foreground">
                <span className="font-mono">{formatClock(log.timestamp)}</span>
                <span className="text-hairline-strong">·</span>
                <span className="inline-flex items-center gap-1.5 truncate">
                  <ServiceMark service={log.service} size="sm" />
                  {log.service}
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="border-b border-hairline bg-well/50 text-[13px] text-muted-foreground">
              <th className="w-[1%] whitespace-nowrap px-3 py-2.5 pr-8 font-medium">Time</th>
              <th className="w-[1%] whitespace-nowrap py-2.5 pr-8 font-medium">Level</th>
              <th className="w-[1%] whitespace-nowrap py-2.5 pr-8 font-medium">Service</th>
              <th className="py-2.5 pr-3 font-medium">Message</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => {
              const selected = log.id === selectedId;
              return (
                <tr
                  key={log.id}
                  onClick={() => onSelect(log)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(log);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className={cn(
                    "cursor-pointer border-b border-hairline text-sm last:border-b-0",
                    selected ? "bg-highlight" : "hover:bg-secondary/70",
                  )}
                >
                  <td className="px-3 py-2.5 pr-8 font-mono text-[13px] whitespace-nowrap text-muted-foreground">
                    {formatClock(log.timestamp)}
                  </td>
                  <td className="py-2.5 pr-8">
                    <LevelBadge level={log.level} />
                  </td>
                  <td className="py-2.5 pr-8">
                    <span className="inline-flex items-center gap-2">
                      <ServiceMark service={log.service} />
                      <span className="text-sm text-foreground">{log.service}</span>
                    </span>
                  </td>
                  <td className="max-w-0 truncate py-2.5 pr-3 text-sm text-foreground">
                    {log.message}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ServiceMark({ service, size = "md" }: { service: string; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-md font-semibold",
        size === "sm" ? "h-4 w-4 text-[9px]" : "h-5 w-5 text-[10px]",
        serviceMarkClass(service),
      )}
    >
      {serviceInitial(service)}
    </span>
  );
}

export function LogListSkeleton() {
  return (
    <section className="glass-panel overflow-hidden rounded-xl">
      <div className="hidden border-b border-hairline bg-well/50 px-3 py-2.5 sm:flex gap-8">
        <Skeleton className="h-3.5 w-12" />
        <Skeleton className="h-3.5 w-12" />
        <Skeleton className="h-3.5 w-16" />
        <Skeleton className="h-3.5 w-20" />
      </div>
      <div className="divide-y divide-hairline">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-3 py-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 flex-1" />
          </div>
        ))}
      </div>
    </section>
  );
}
