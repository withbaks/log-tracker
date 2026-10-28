"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PlusIcon } from "lucide-react";
import { ErrorBanner } from "@/components/error-banner";
import { PageHeader } from "@/components/layout/page-header";
import { ProjectSummaryCard } from "@/components/project-summary-card";
import { SetupSnippet } from "@/components/setup-snippet";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  useOrgRefresh,
  useOrgSession,
  useOrgSessionSetter,
  useOrganization,
} from "@/components/org-shell";
import { ApiError, createProject, getProjectStats } from "@/lib/api";
import { projectFromPayload, saveProjectSecrets } from "@/lib/session";
import type { Project, ProjectStats } from "@/lib/types";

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
  const [statsById, setStatsById] = useState<Record<string, ProjectStats | null>>({});
  const [statsLoading, setStatsLoading] = useState(organization.projects.length > 0);

  useEffect(() => {
    const projects = organization.projects;
    if (projects.length === 0) {
      setStatsLoading(false);
      return;
    }
    let cancelled = false;
    setStatsLoading(true);
    void Promise.all(
      projects.map(async (project) => {
        try {
          const stats = await getProjectStats(
            session.organizationId,
            project.id,
            session.dashboardToken,
          );
          return [project.id, stats] as const;
        } catch {
          return [project.id, null] as const;
        }
      }),
    ).then((entries) => {
      if (cancelled) {
        return;
      }
      setStatsById(Object.fromEntries(entries));
      setStatsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [organization.projects, session.dashboardToken, session.organizationId]);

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
      <div className="animate-rise">
        <PageHeader
          title="Project ready"
          description="Copy the ingest key now. ProdTruth stores only a hash on the server."
        />
        <div className="glass-panel mt-4 space-y-5 rounded-xl p-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Field label="Project ID" value={created.id} copy />
            <Field label="API key" value={created.apiKey ?? ""} copy />
            <div className="lg:col-span-2">
              <Field label="Ingest URL" value={created.ingestUrl} copy />
            </div>
          </div>
          <SetupSnippet ingestUrl={created.ingestUrl} apiKey={created.apiKey} />
          <Button onClick={() => router.push(`/o/${session.organizationId}/p/${created.id}`)}>
            Open logs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-rise">
      <PageHeader
        title="Projects"
        description="A high-level look at volume, errors, and ingest health across every project."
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
      )}
    </div>
  );
}
