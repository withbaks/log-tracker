import { formatRelative } from "@/lib/time";
import type { IngestStatus } from "@/lib/types";

const LABELS: Record<IngestStatus, string> = {
  live: "Logs arriving",
  idle: "Idle",
  waiting: "Waiting for logs",
};

export function StatusPill({
  status,
  lastReceivedAt,
}: {
  status: IngestStatus;
  lastReceivedAt: string | null;
}) {
  const color =
    status === "live"
      ? "bg-lime-300/15 text-lime-300 ring-lime-300/30"
      : status === "idle"
        ? "bg-amber-300/10 text-amber-200 ring-amber-300/20"
        : "bg-stone-500/10 text-stone-300 ring-stone-500/20";

  return (
    <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs ring-1 ${color}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${status === "live" ? "animate-pulse bg-lime-300" : "bg-current"}`}
      />
      <span>{LABELS[status]}</span>
      {lastReceivedAt ? (
        <span className="text-current/70">Last {formatRelative(lastReceivedAt)}</span>
      ) : null}
    </div>
  );
}
