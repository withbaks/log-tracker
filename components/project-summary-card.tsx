"use client";

import { StatusPill } from "@/components/status-pill";
import { formatMs } from "@/lib/alerts";
import { formatCount, formatRelative } from "@/lib/time";
import type { HourBucket, IngestStatus, LevelCounts, Project, ProjectStats } from "@/lib/types";
import { cn } from "cn";

const EMPTY_LEVELS: LevelCounts = {
  debug: 0,
  info: 0,
  warn: 0,
  error: 0,
  fatal: 0,
};

const LEVEL_BAR: { key: keyof LevelCounts; className: string }[] = [
  { key: "debug", className: "bg-muted-foreground/35" },
  { key: "info", className: "bg-status-good-fg" },
  { key: "warn", className: "bg-status-warn-fg" },
  { key: "error", className: "bg-status-critical-fg" },
  { key: "fatal", className: "bg-status-serious-fg" },
];

type Health = "healthy" | "issues" | "quiet" | "waiting";

function projectHealth(project: Project, stats: ProjectStats | null): Health {
  const count = stats?.logCount ?? project.logCount;
  const last = stats?.lastReceivedAt ?? stats?.lastLogAt ?? project.lastLogAt;
  const levels = stats?.levels ?? EMPTY_LEVELS;
  const errors = levels.error + levels.fatal;
  const recentErrors = stats?.last24hErrors ?? 0;
  const errorRate = count > 0 ? errors / count : 0;

  if (!last || count === 0) {
    return "waiting";
  }
  const ingest = stats?.status ?? ingestFromLast(last, count);
  if (recentErrors > 0 || (stats?.errorBurst?.last5m ?? 0) >= 5) {
    return "issues";
  }
  if ((stats?.authFails?.last5m ?? 0) >= 10) {
    return "issues";
  }
  if ((stats?.checks?.failing ?? 0) > 0) {
    return "issues";
  }
  if (stats?.latency && stats.latency.samples >= 5 && stats.latency.p95 >= 1000) {
    return "issues";
  }
  if (ingest === "idle") {
    return "quiet";
  }
  if (errorRate >= 0.05) {
    return "issues";
  }
  return "healthy";
}

function ingestFromLast(last: string, count: number): IngestStatus {
  if (!last || count === 0) {
    return "waiting";
  }
  if (Date.now() - new Date(last).getTime() <= 2 * 60 * 1000) {
    return "live";
  }
  return "idle";
}

function healthPill(health: Health): { status: string; label: string } {
  if (health === "healthy") {
    return { status: "ok", label: "Healthy" };
  }
  if (health === "issues") {
    return { status: "failed", label: "Issues" };
  }
  if (health === "quiet") {
    return { status: "offline", label: "Quiet" };
  }
  return { status: "waiting", label: "Waiting" };
}

export function ProjectSummaryCard({
  project,
  stats,
  loading,
  onOpen,
}: {
  project: Project;
  stats: ProjectStats | null;
  loading?: boolean;
  onOpen: () => void;
}) {
  const health = projectHealth(project, stats);
  const pill = healthPill(health);
  const levels = stats?.levels ?? EMPTY_LEVELS;
  const logCount = stats?.logCount ?? project.logCount;
  const lastAt = stats?.lastReceivedAt ?? stats?.lastLogAt ?? project.lastLogAt;
  const hours = stats?.hours;
  const last24h = stats?.last24h;
  const last24hErrors = stats?.last24hErrors ?? 0;
  const serviceCount = stats?.services.length ?? 0;
  const problemCount = levels.error + levels.fatal;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="glass-panel flex flex-col rounded-xl p-4 text-left transition hover:bg-card/80"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold tracking-tight text-foreground">
            {project.name}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {lastAt ? `Last log ${formatRelative(lastAt)}` : "No logs yet"}
          </p>
        </div>
        {loading && !stats ? (
          <div className="h-6 w-16 animate-pulse rounded-md bg-secondary" />
        ) : (
          <StatusPill status={pill.status} label={pill.label} />
        )}
      </div>

      <HourSparkline hours={hours} loading={loading && !hours} />

      <LevelMix levels={levels} total={logCount} />

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Metric label="Logs" value={formatCount(logCount)} />
        <Metric
          label="Errors"
          value={formatCount(problemCount)}
          warn={problemCount > 0}
        />
        <Metric
          label="24h"
          value={
            last24h == null && loading ? "..." : formatCount(last24h ?? 0)
          }
          warn={last24hErrors > 0}
        />
      </div>
      {stats?.latency || stats?.cpu || stats?.rssMb ? (
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Metric
            label="p95"
            value={stats.latency ? formatMs(stats.latency.p95) : "-"}
            warn={Boolean(stats.latency && stats.latency.p95 >= 1000)}
          />
          <Metric
            label="CPU"
            value={stats.cpu ? `${Math.round(stats.cpu.latest)}%` : "-"}
            warn={Boolean(stats.cpu && stats.cpu.latest >= 85)}
          />
          <Metric
            label="RSS"
            value={stats.rssMb ? `${Math.round(stats.rssMb.latest)} MB` : "-"}
          />
        </div>
      ) : null}
      <p className="mt-3 text-[11px] text-muted-foreground">
        {serviceCount === 0
          ? "No services yet"
          : `${serviceCount} ${serviceCount === 1 ? "service" : "services"}`}
        {stats?.checks && stats.checks.total > 0
          ? stats.checks.failing > 0
            ? ` · ${stats.checks.failing} ${stats.checks.failing === 1 ? "check" : "checks"} failing`
            : ` · ${stats.checks.total} ${stats.checks.total === 1 ? "check" : "checks"} passing`
          : null}
      </p>
    </button>
  );
}

function Metric({
  label,
  value,
  warn,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div>
      <p className="text-[11px] tracking-wide text-muted-foreground uppercase">{label}</p>
      <p
        className={cn(
          "mt-0.5 font-mono text-sm tabular-nums",
          warn ? "text-status-critical-fg" : "text-foreground",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function LevelMix({ levels, total }: { levels: LevelCounts; total: number }) {
  const parts = LEVEL_BAR.map((item) => ({
    ...item,
    count: levels[item.key],
  })).filter((item) => item.count > 0);

  return (
    <div className="mt-3">
      <div
        className="flex h-2 overflow-hidden rounded-full bg-well"
        aria-hidden="true"
      >
        {total === 0 || parts.length === 0 ? (
          <span className="h-full w-full bg-secondary" />
        ) : (
          parts.map((item) => (
            <span
              key={item.key}
              className={cn("h-full min-w-0", item.className)}
              style={{ flexGrow: item.count, flexBasis: 0 }}
            />
          ))
        )}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
        {parts.length === 0 ? (
          <span>No severity mix yet</span>
        ) : (
          parts.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5 capitalize">
              <span className={cn("size-1.5 rounded-full", item.className)} />
              {item.key} {formatCount(item.count)}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

function HourSparkline({
  hours,
  loading,
}: {
  hours?: HourBucket[];
  loading?: boolean;
}) {
  const max = Math.max(1, ...(hours ?? []).map((hour) => hour.count));

  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
          Last 24 hours
        </p>
        <p className="text-[11px] text-muted-foreground">Volume</p>
      </div>
      <div
        className="flex h-16 items-end gap-0.5"
        role="img"
        aria-label="Log volume over the last 24 hours"
      >
        {(hours ?? Array.from({ length: 24 }, () => null)).map((hour, index) => {
          const filled = Boolean(hour && hour.count > 0);
          const height = filled ? Math.max(20, (hour!.count / max) * 100) : 6;
          return (
            <span
              key={hour?.at ?? index}
              className={cn(
                "min-w-0 flex-1 rounded-sm",
                loading
                  ? "animate-pulse bg-secondary"
                  : hour && hour.errors > 0
                    ? "bg-status-critical-fg"
                    : filled
                      ? "bg-ember"
                      : "bg-secondary/80",
              )}
              style={{ height: `${height}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}
