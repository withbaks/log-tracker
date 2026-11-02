"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodeIcon, PlusIcon } from "lucide-react";
import { ErrorBanner } from "@/components/error-banner";
import { PageHeader } from "@/components/layout/page-header";
import { HealthSuggestions } from "@/components/health-suggestions";
import { ProjectSummaryCard } from "@/components/project-summary-card";
import { SetupSheet } from "@/components/project-settings-sheets";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/copy-button";
import { CredentialCell, CredentialStrip } from "@/components/ui/credential-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  useOrgRefresh,
  useOrgSession,
  useOrgSessionSetter,
  useOrganization,
} from "@/components/org-shell";
import { ApiError, createProject, getProjectStats } from "@/lib/api";
import { projectFromPayload, saveProjectSecrets } from "@/lib/session";
import { useLiveRefresh } from "@/lib/use-live-refresh";
import type { Project, ProjectStats, PulseSuggestion } from "@/lib/types";

export default function OrganizationPage() {
  const router = useRouter();
  const session = useOrgSession();
  const organization = useOrganization();
  const setSession = useOrgSessionSetter();
  const refresh = useOrgRefresh();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(organization.projects.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Project | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [statsById, setStatsById] = useState<Record<string, ProjectStats | null>>({});
  const [statsLoading, setStatsLoading] = useState(organization.projects.length > 0);
  const statsRequest = useRef(0);

  const loadStats = useCallback(
    async (silent = false) => {
      const projects = organization.projects;
      const request = ++statsRequest.current;
      if (projects.length === 0) {
        setStatsById({});
        setStatsLoading(false);
        return;
      }
      if (!silent) {
        setStatsLoading(true);
      }
      try {
        const entries = await Promise.all(
          projects.map(async (project) => {
            try {
              const stats = await getProjectStats(
                session.organizationId,
                project.id,
                session.dashboardToken,
              );
              return [project.id, stats] as const;
            } catch (caught) {
              if (caught instanceof ApiError && caught.status === 429) {
                throw caught;
              }
              return [project.id, null] as const;
            }
          }),
        );
        if (request !== statsRequest.current) {
          return;
        }
        setStatsById(Object.fromEntries(entries));
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 429) {
          return;
        }
      } finally {
        if (request === statsRequest.current) {
          setStatsLoading(false);
        }
      }
    },
    [organization.projects, session.dashboardToken, session.organizationId],
  );

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useLiveRefresh(loadStats);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const project = await createProject(
        session.organizationId,
        session.dashboardToken,
        name.trim(),
      );
      const stored = projectFromPayload(project);
      saveProjectSecrets(session.organizationId, stored);
      setSession({
        ...session,
        lastProjectId: stored.projectId,
        projects: {
          ...session.projects,
          [stored.projectId]: stored,
        },
      });
      await refresh();
      setCreated(project);
      setName("");
      setCreating(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create a project.");
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <div className="animate-rise space-y-4">
        <PageHeader
          title={`${created.name} is ready`}
          description="Copy the API key now. After this, only a hash is stored on the server."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setSetupOpen(true)}>
                <CodeIcon aria-hidden="true" className="size-3.5" />
                Set up ingest
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  router.push(`/o/${session.organizationId}/p/${created.id}`)
                }
              >
                Open logs
              </Button>
            </div>
          }
        />
        <section className="glass-panel rounded-xl px-3.5 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                API key
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Shown once. Send as a Bearer token with every request.
              </p>
            </div>
            {created.apiKey ? (
              <CopyButton value={created.apiKey} label="Copy API key" />
            ) : null}
          </div>
          <p className="mt-2 break-all font-mono text-sm text-foreground">
            {created.apiKey ?? "Key was not returned. Rotate it in Settings."}
          </p>
        </section>
        <CredentialStrip columns={2}>
          <CredentialCell
            label="Ingest URL"
            hint="POST logs here from your app"
            value={created.ingestUrl}
            copyLabel="Copy ingest URL"
          />
          <CredentialCell
            label="Project ID"
            hint="This project's id in snippets and the API"
            value={created.id}
            copyLabel="Copy project ID"
          />
        </CredentialStrip>
        {setupOpen ? (
          <SetupSheet
            ingestUrl={created.ingestUrl}
            apiKey={created.apiKey}
            onClose={() => setSetupOpen(false)}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="animate-rise">
      <PageHeader
        title="Overview"
        description="A pulse across every project: ingest, errors, latency, and what to fix first."
        actions={
          organization.projects.length > 0 && !creating ? (
            <Button size="sm" onClick={() => setCreating(true)}>
              <PlusIcon className="size-3.5" />
              New project
            </Button>
          ) : null
        }
      />

      {creating ? (
        <form
          onSubmit={(event) => void onCreate(event)}
          className="glass-panel mb-4 flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-end"
        >
          <label className="block min-w-0 flex-1 space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Project name</span>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="production-api"
              required
              autoFocus
              maxLength={64}
            />
          </label>
          <div className="flex gap-2">
            {organization.projects.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setCreating(false);
                  setError(null);
                }}
              >
                Cancel
              </Button>
            ) : null}
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      ) : null}
      {error ? (
        <div className="mb-4">
          <ErrorBanner message={error} />
        </div>
      ) : null}

      {organization.projects.length === 0 && !creating ? (
        <EmptyState
          title="No projects yet"
          description={
            organization.role === "owner"
              ? "Create a project to get an ingest URL."
              : "Ask an owner to assign you, or create a project here."
          }
        />
      ) : (
        <>
          <HealthSuggestions
            items={collectSuggestions(
              session.organizationId,
              organization.projects,
              statsById,
            )}
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {organization.projects.map((project) => (
              <ProjectSummaryCard
                key={project.id}
                project={project}
                stats={statsById[project.id] ?? null}
                loading={statsLoading && !(project.id in statsById)}
                onOpen={() => router.push(`/o/${session.organizationId}/p/${project.id}`)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const CHECK_SUGGESTIONS = new Set(["check_fail", "deploy_scan", "pressure"]);

function collectSuggestions(
  orgId: string,
  projects: Project[],
  statsById: Record<string, ProjectStats | null>,
): Array<PulseSuggestion & { projectName?: string; href?: string }> {
  const ranked: Array<PulseSuggestion & { projectName?: string; href?: string; rank: number }> =
    [];
  const order = [
    "check_fail",
    "error_burst",
    "silent_ingest",
    "latency_p95",
    "auth_spike",
    "not_found",
    "deploy_scan",
    "pressure",
    "scanner",
    "cors",
    "rate_limited",
    "cpu",
    "memory",
    "polling",
  ];
  for (const project of projects) {
    const stats = statsById[project.id];
    for (const item of stats?.suggestions ?? []) {
      ranked.push({
        ...item,
        projectName: project.name,
        href: CHECK_SUGGESTIONS.has(item.id)
          ? `/o/${orgId}/p/${project.id}/checks`
          : `/o/${orgId}/p/${project.id}`,
        rank: order.indexOf(item.id) === -1 ? 99 : order.indexOf(item.id),
      });
    }
  }
  return ranked
    .sort((left, right) => left.rank - right.rank)
    .slice(0, 3)
    .map(({ rank: _rank, ...item }) => item);
}
