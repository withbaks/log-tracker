"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIcon, ChevronRightIcon, PlusIcon } from "lucide-react";
import { ErrorBanner } from "@/components/error-banner";
import {
  AddCheckSheet,
  CheckDetailSheet,
  PressureSheet,
} from "@/components/check-sheets";
import { PageHeader } from "@/components/layout/page-header";
import { ChecksSkeleton } from "@/components/layout/skeletons";
import { ConfirmSheet } from "@/components/team-sheets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  useCurrentProject,
  useCurrentUser,
  useOrganization,
  useOrgSession,
} from "@/components/org-shell";
import {
  ApiError,
  createProjectCheck,
  getProject,
  getProjectChecks,
  removeProjectCheck,
  runDeployScan,
  runProjectCheck,
  startPressureRun,
  updateProjectCheck,
} from "@/lib/api";
import { formatMs } from "@/lib/alerts";
import { formatRelative } from "@/lib/time";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import type { ProbeCheck, Project, ProjectChecks } from "@/lib/types";

type SheetKind = "add" | "check" | null;
type NestedKind = "pressure" | "remove" | null;

export default function ChecksPage() {
  const session = useOrgSession();
  const organization = useOrganization();
  const user = useCurrentUser();
  const current = useCurrentProject();
  const projectId = current?.projectId;
  const [project, setProject] = useState<Project | null>(null);
  const [data, setData] = useState<ProjectChecks | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [nested, setNested] = useState<NestedKind>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!projectId) {
        return;
      }
      if (!silent) {
        setLoading(true);
      }
      try {
        const [nextProject, nextChecks] = await Promise.all([
          getProject(session.organizationId, projectId, session.dashboardToken),
          getProjectChecks(session.organizationId, projectId, session.dashboardToken),
        ]);
        setProject(nextProject);
        setData(nextChecks);
        setError(null);
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 429) {
          return;
        }
        setError(caught instanceof ApiError ? caught.message : "Could not load checks.");
      } finally {
        setLoading(false);
      }
    },
    [projectId, session.dashboardToken, session.organizationId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const running = data?.pressureRuns.some((run) => run.status === "running") ?? false;
  useLiveRefresh(load, running ? 2000 : 8000);

  const selected = useMemo(
    () => data?.checks.find((item) => item.id === selectedId) ?? null,
    [data, selectedId],
  );
  const canManage =
    organization.role === "owner" ||
    Boolean(
      project?.members?.some((member) => member.userId === user.userId && member.role === "admin"),
    );
  const latestScan = data?.deployScans[0] ?? null;

  async function addCheck(input: {
    name: string;
    url: string;
    method: string;
    expectedStatus: number;
    intervalSeconds: number;
    headers?: Record<string, string>;
    body?: string;
    expectHeader?: string;
    expectValue?: string;
    expectJsonPath?: string;
    expectJsonValue?: string;
  }) {
    if (!projectId) {
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      await createProjectCheck(
        session.organizationId,
        projectId,
        session.dashboardToken,
        input,
      );
      await load(true);
      return true;
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save that check.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function runSelected() {
    if (!projectId || !selected) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await runProjectCheck(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selected.id,
      );
      setData((currentData) =>
        currentData
          ? {
              ...currentData,
              checks: currentData.checks.map((item) => (item.id === next.id ? next : item)),
            }
          : currentData,
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not run that check.");
    } finally {
      setBusy(false);
    }
  }

  async function scanSelected() {
    if (!projectId || !selected) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const scan = await runDeployScan(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selected.id,
      );
      setData((currentData) =>
        currentData
          ? { ...currentData, deployScans: [scan, ...currentData.deployScans].slice(0, 10) }
          : currentData,
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not scan that URL.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleSelected(enabled: boolean) {
    if (!projectId || !selected) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await updateProjectCheck(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selected.id,
        { enabled },
      );
      setData((currentData) =>
        currentData
          ? {
              ...currentData,
              checks: currentData.checks.map((item) => (item.id === next.id ? next : item)),
            }
          : currentData,
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not update that check.");
    } finally {
      setBusy(false);
    }
  }

  async function startPressure(concurrency: number, durationSeconds: number) {
    if (!projectId || !selected) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const run = await startPressureRun(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selected.id,
        concurrency,
        durationSeconds,
      );
      setData((currentData) =>
        currentData
          ? { ...currentData, pressureRuns: [run, ...currentData.pressureRuns].slice(0, 10) }
          : currentData,
      );
      setNested(null);
      setSheet(null);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not start that pressure run.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function removeSelected() {
    if (!projectId || !selected) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await removeProjectCheck(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selected.id,
      );
      setData(next);
      setNested(null);
      setSheet(null);
      setSelectedId(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not remove that check.");
    } finally {
      setBusy(false);
    }
  }

  if (!current || !projectId) {
    return <ErrorBanner message="This project is not in the current team." />;
  }

  if (loading && !data) {
    return <ChecksSkeleton />;
  }

  const checks = data?.checks ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Checks"
        description="Probe a saved URL. Runs write logs. Pressure and deploy scans stay on that URL."
        actions={
          canManage ? (
            <Button
              size="sm"
              onClick={() => {
                setError(null);
                setNested(null);
                setSheet("add");
              }}
            >
              <PlusIcon aria-hidden="true" className="size-3.5" />
              Add check
            </Button>
          ) : null
        }
      />
      {error && !sheet ? <ErrorBanner message={error} /> : null}

      {checks.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No checks yet"
          description="Save an https health URL. ProdTruth will call it, write a log, and let you pressure-test or scan the same address."
          actions={
            canManage ? (
              <Button
                size="sm"
                onClick={() => {
                  setError(null);
                  setSheet("add");
                }}
              >
                Add check
              </Button>
            ) : null
          }
        />
      ) : (
        <section className="glass-panel overflow-hidden rounded-xl">
          <ul className="divide-y divide-hairline">
            {checks.map((check) => (
              <li key={check.id}>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNested(null);
                    setSelectedId(check.id);
                    setSheet("check");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{check.name}</span>
                      <Badge variant={check.enabled ? "secondary" : "outline"}>
                        {check.enabled ? "On" : "Off"}
                      </Badge>
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                      {check.method} {check.url}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-xs text-foreground">{resultLabel(check)}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">
                      {check.lastRunAt ? formatRelative(check.lastRunAt) : "Waiting"}
                    </span>
                  </span>
                  <ChevronRightIcon
                    className="size-3.5 shrink-0 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.pressureRuns.length > 0 ? (
        <section className="glass-panel overflow-hidden rounded-xl">
          <div className="border-b border-hairline px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">Pressure</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Confirmed ramps against a saved URL, with a crash-point guess.
            </p>
          </div>
          <ul className="divide-y divide-hairline">
            {data.pressureRuns.map((run) => (
              <li key={run.id} className="px-4 py-3">
                <p className="text-sm text-foreground">
                  {run.checkName} · {run.concurrency} concurrent · {run.durationSeconds}s
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {run.status === "running"
                    ? "Running..."
                    : run.summary || `${run.requests} requests, ${run.errors} errors`}
                  {run.p95 !== null ? ` · p95 ${formatMs(run.p95)}` : ""}
                  {run.breakingAt ? ` · breaking around ${run.breakingAt}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {latestScan ? (
        <section className="glass-panel overflow-hidden rounded-xl">
          <div className="border-b border-hairline px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">Deploy scan</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              CORS, rate-limit headers, TLS, and health on {latestScan.checkName}.
            </p>
          </div>
          <ul className="divide-y divide-hairline">
            {latestScan.items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 px-4 py-3">
                <Badge variant={item.ok ? "secondary" : "outline"}>
                  {item.ok ? "Ready" : "Look"}
                </Badge>
                <div className="min-w-0">
                  <p className="text-sm text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {sheet === "add" ? (
        <AddCheckSheet
          busy={busy}
          error={error}
          onClose={() => {
            setError(null);
            setSheet(null);
          }}
          onSave={addCheck}
        />
      ) : null}

      {sheet === "check" && selected ? (
        <CheckDetailSheet
          check={selected}
          canManage={canManage}
          busy={busy}
          error={nested ? null : error}
          nestedOpen={nested !== null}
          onClose={() => {
            setError(null);
            setSheet(null);
            setSelectedId(null);
          }}
          onRun={() => void runSelected()}
          onScan={() => void scanSelected()}
          onPressure={() => {
            setError(null);
            setNested("pressure");
          }}
          onToggle={(enabled) => void toggleSelected(enabled)}
          onRemove={() => {
            setError(null);
            setNested("remove");
          }}
        />
      ) : null}

      {nested === "pressure" && selected ? (
        <PressureSheet
          checkName={selected.name}
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onStart={(concurrency, durationSeconds) =>
            void startPressure(concurrency, durationSeconds)
          }
        />
      ) : null}

      {nested === "remove" && selected ? (
        <ConfirmSheet
          eyebrow="Checks"
          title={`Remove ${selected.name}?`}
          description="Scheduled runs, pressure history, and scans for this URL stop."
          confirmLabel="Remove"
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onConfirm={() => void removeSelected()}
        />
      ) : null}
    </div>
  );
}

function resultLabel(check: ProbeCheck): string {
  if (check.lastOk === null) {
    return "Waiting";
  }
  if (check.lastOk) {
    return check.lastDurationMs !== null ? formatMs(check.lastDurationMs) : "OK";
  }
  return "Failed";
}
