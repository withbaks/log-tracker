"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LogDetail } from "@/components/log-detail";
import { LogFiltersForm } from "@/components/log-filters";
import { LogList, LogListSkeleton } from "@/components/log-list";
import { SetupSnippet } from "@/components/setup-snippet";
import { StatusPill } from "@/components/status-pill";
import { useWorkspaceSession } from "@/components/workspace-shell";
import { ApiError, getLog, getWorkspaceStats, listLogs, sendTestLog } from "@/lib/api";
import { rangeToFrom } from "@/lib/time";
import type { LogEntry, LogFilters, WorkspaceStats } from "@/lib/types";

const EMPTY_FILTERS: LogFilters = {
  q: "",
  level: "",
  service: "",
  range: "24h",
};

export default function DashboardPage() {
  const session = useWorkspaceSession();
  const [filters, setFilters] = useState<LogFilters>(EMPTY_FILTERS);
  const [debouncedQ, setDebouncedQ] = useState("");
  const [stats, setStats] = useState<WorkspaceStats | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<LogEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testState, setTestState] = useState<string | null>(null);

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

  const refresh = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
      }
      try {
        const [nextStats, nextLogs] = await Promise.all([
          getWorkspaceStats(session.workspaceId, session.dashboardToken),
          listLogs(session.workspaceId, session.dashboardToken, query),
        ]);
        setStats(nextStats);
        setLogs(nextLogs.items);
        setNextCursor(nextLogs.nextCursor);
        setError(null);
      } catch (caught) {
        setError(
          caught instanceof ApiError ? caught.message : "Could not load logs.",
        );
      } finally {
        setLoading(false);
      }
    },
    [query, session.dashboardToken, session.workspaceId],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") {
        void refresh(true);
      }
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh(true);
      }
    }, 4000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  async function loadMore() {
    if (!nextCursor) {
      return;
    }
    setLoadingMore(true);
    try {
      const page = await listLogs(session.workspaceId, session.dashboardToken, {
        ...query,
        cursor: nextCursor,
      });
      setLogs((current) => [...current, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not load more logs.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function openLog(log: LogEntry) {
    setSelected(log);
    try {
      const full = await getLog(session.workspaceId, session.dashboardToken, log.id);
      setSelected(full);
    } catch {
      setSelected(log);
    }
  }

  async function sendSample() {
    if (!session.apiKey) {
      setTestState("The API key is not stored in this browser. Copy it from settings after rotating.");
      return;
    }
    setTestState("Sending test log...");
    try {
      await sendTestLog(session.ingestUrl, session.apiKey);
      setTestState("Test log sent.");
      await refresh(true);
    } catch (caught) {
      setTestState(caught instanceof ApiError ? caught.message : "Could not send a test log.");
    }
  }

  const empty = !loading && logs.length === 0 && !error;
  const hasStoredLogs = (stats?.logCount ?? 0) > 0;

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-stone-50">Logs</h1>
          <p className="text-sm text-stone-400">
            {stats ? `${stats.logCount} stored` : "Loading workspace status"}
          </p>
        </div>
        {stats ? (
          <StatusPill status={stats.status} lastReceivedAt={stats.lastReceivedAt} />
        ) : (
          <div className="h-7 w-40 animate-pulse rounded-full bg-stone-800" />
        )}
      </div>

      <LogFiltersForm
        filters={filters}
        services={stats?.services ?? []}
        onChange={setFilters}
      />

      <div className="mt-4 overflow-hidden rounded-xl border border-stone-800 bg-stone-950/70">
        {error ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-rose-200">{error}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-4 rounded-md bg-lime-300 px-3 py-1.5 text-sm font-semibold text-stone-950"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <LogListSkeleton />
        ) : empty ? (
          <EmptyState
            ingestUrl={session.ingestUrl}
            apiKey={session.apiKey}
            hasFilters={hasStoredLogs}
            testState={testState}
            onSendTest={() => void sendSample()}
          />
        ) : (
          <>
            <LogList logs={logs} selectedId={selected?.id ?? null} onSelect={(log) => void openLog(log)} />
            {nextCursor ? (
              <div className="border-t border-stone-800 p-3 text-center">
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  className="text-sm text-lime-300 hover:text-lime-200 disabled:opacity-60"
                >
                  {loadingMore ? "Loading..." : "Load older logs"}
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
      <LogDetail log={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function EmptyState({
  ingestUrl,
  apiKey,
  hasFilters,
  testState,
  onSendTest,
}: {
  ingestUrl: string;
  apiKey?: string;
  hasFilters: boolean;
  testState: string | null;
  onSendTest: () => void;
}) {
  if (hasFilters) {
    return (
      <div className="px-5 py-16 text-center">
        <h2 className="text-base font-medium text-stone-100">No logs match these filters</h2>
        <p className="mt-2 text-sm text-stone-400">Try a different search, severity, service, or time range.</p>
      </div>
    );
  }

  return (
    <div className="px-5 py-10">
      <h2 className="text-lg font-medium text-stone-50">Waiting for the first log</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-stone-400">
        Add this snippet to your app or server. New entries show up here as soon as they are ingested.
      </p>
      <div className="mt-5">
        <SetupSnippet ingestUrl={ingestUrl} apiKey={apiKey} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onSendTest}
          className="rounded-md bg-lime-300 px-3 py-1.5 text-sm font-semibold text-stone-950 hover:bg-lime-200"
        >
          Send a test log
        </button>
        {testState ? <p className="text-sm text-stone-400">{testState}</p> : null}
      </div>
    </div>
  );
}
