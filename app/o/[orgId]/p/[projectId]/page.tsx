"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { InboxIcon } from "lucide-react";
import { ErrorBanner } from "@/components/error-banner";
import { LogDetail } from "@/components/log-detail";
import { LogFiltersForm } from "@/components/log-filters";
import { LogList, LogListSkeleton } from "@/components/log-list";
import { PageHeader } from "@/components/layout/page-header";
import { SetupSheet } from "@/components/project-settings-sheets";
import { StatusPill, formatStatusLabel } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useCurrentProject, useOrgSession } from "@/components/org-shell";
import { ApiError, getLog, getProjectStats, listLogs, sendTestLog } from "@/lib/api";
import { formatRelative, rangeToFrom } from "@/lib/time";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import type { LogEntry, LogFilters, ProjectStats } from "@/lib/types";

const EMPTY_FILTERS: LogFilters = {
  q: "",
  level: "",
  service: "",
  range: "24h",
};

export default function DashboardPage() {
  const session = useOrgSession();
  const project = useCurrentProject();
  const [filters, setFilters] = useState<LogFilters>(EMPTY_FILTERS);
  const [debouncedQ, setDebouncedQ] = useState("");
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<LogEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testState, setTestState] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(filters.q), 250);
    return () => window.clearTimeout(timer);
  }, [filters.q]);

  const query = useMemo(
    () => ({
      q: debouncedQ.trim() || undefined,
      level: filters.level || undefined,
      service: filters.service || undefined,
      from: rangeToFrom(filters.range),
    }),
    [debouncedQ, filters.level, filters.service, filters.range],
  );

  const projectId = project?.projectId;
  const refresh = useCallback(
    async (silent = false) => {
      if (!projectId) {
        return;
      }
      if (!silent) {
        setLoading(true);
      }
      try {
        const [nextStats, nextLogs] = await Promise.all([
          getProjectStats(session.organizationId, projectId, session.dashboardToken),
          listLogs(session.organizationId, projectId, session.dashboardToken, query),
        ]);
        setStats(nextStats);
        setLogs(nextLogs.items);
        setNextCursor(nextLogs.nextCursor);
        setError(null);
      } catch (caught) {
        const rateLimited = caught instanceof ApiError && caught.status === 429;
        if (rateLimited) {
          return;
        }
        setError(
          caught instanceof ApiError ? caught.message : "Could not load logs.",
        );
      } finally {
        setLoading(false);
      }
    },
    [projectId, query, session.dashboardToken, session.organizationId],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useLiveRefresh(refresh);

  if (!project) {
    return <ErrorBanner message="This project is not in the current team." />;
  }

  async function loadMore() {
    if (!nextCursor || !project) {
      return;
    }
    setLoadingMore(true);
    try {
      const page = await listLogs(
        session.organizationId,
        project.projectId,
        session.dashboardToken,
        {
          ...query,
          cursor: nextCursor,
        },
      );
      setLogs((current) => [...current, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not load more logs.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function openLog(log: LogEntry) {
    if (!project) {
      return;
    }
    setSelected(log);
    try {
      const full = await getLog(
        session.organizationId,
        project.projectId,
        session.dashboardToken,
        log.id,
      );
      setSelected(full);
    } catch {
      setSelected(log);
    }
  }

  async function sendSample() {
    if (!project?.apiKey) {
      setTestState("The API key is not stored in this browser. Copy it from settings after rotating.");
      return;
    }
    setTestState("Sending test log...");
    try {
      await sendTestLog(project.ingestUrl, project.apiKey);
      setTestState("Test log sent.");
      await refresh(true);
    } catch (caught) {
      setTestState(caught instanceof ApiError ? caught.message : "Could not send a test log.");
    }
  }

  const empty = !loading && logs.length === 0 && !error;
  const hasStoredLogs = (stats?.logCount ?? 0) > 0;
  const statusLabel = stats
    ? stats.lastReceivedAt
      ? `${formatStatusLabel(stats.status)} · ${formatRelative(stats.lastReceivedAt)}`
      : formatStatusLabel(stats.status)
    : "";

  return (
    <div className="animate-rise">
      <PageHeader
        title="Logs"
        actions={
          stats ? (
            <StatusPill status={stats.status} label={statusLabel} />
          ) : (
            <div className="h-6 w-36 animate-pulse rounded-md bg-secondary" />
          )
        }
      />

      {hasStoredLogs ? (
        <div className="mt-1">
          <LogFiltersForm
            filters={filters}
            services={stats?.services ?? []}
            onChange={setFilters}
          />
        </div>
      ) : null}

      <div className="mt-4">
        {error ? (
          <div className="py-8">
            <ErrorBanner message={error} />
            <Button type="button" size="sm" className="mt-4" onClick={() => void refresh()}>
              Try again
            </Button>
          </div>
        ) : loading ? (
          <LogListSkeleton />
        ) : empty ? (
          <LogsEmpty
            hasFilters={hasStoredLogs}
            testState={testState}
            onSendTest={() => void sendSample()}
            onOpenSetup={() => setSetupOpen(true)}
          />
        ) : (
          <>
            <LogList logs={logs} selectedId={selected?.id ?? null} onSelect={(log) => void openLog(log)} />
            {nextCursor ? (
              <div className="py-3 text-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                >
                  {loadingMore ? "Loading..." : "Load older logs"}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
      <LogDetail log={selected} onClose={() => setSelected(null)} />
      {setupOpen ? (
        <SetupSheet
          ingestUrl={project.ingestUrl}
          apiKey={project.apiKey}
          onClose={() => setSetupOpen(false)}
        />
      ) : null}
    </div>
  );
}

function LogsEmpty({
  hasFilters,
  testState,
  onSendTest,
  onOpenSetup,
}: {
  hasFilters: boolean;
  testState: string | null;
  onSendTest: () => void;
  onOpenSetup: () => void;
}) {
  return (
    <section className="glass-panel rounded-xl px-4 py-8">
      {hasFilters ? (
        <EmptyState
          compact
          icon={InboxIcon}
          title="No logs match these filters"
          description="Try a different search, severity, service, or time range."
        />
      ) : (
        <EmptyState
          compact
          icon={InboxIcon}
          title="No logs yet"
          description="Send a test log to confirm ingest, or open setup to add this project to your app."
          actions={
            <>
              <Button type="button" size="sm" onClick={onSendTest}>
                Send a test log
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={onOpenSetup}>
                Set up ingest
              </Button>
            </>
          }
        />
      )}
      {testState ? (
        <p className="mt-3 pl-11 text-sm text-muted-foreground">{testState}</p>
      ) : null}
    </section>
  );
}
