"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ErrorBanner } from "@/components/error-banner";
import { PageHeader } from "@/components/layout/page-header";
import { SetupSnippet } from "@/components/setup-snippet";
import { Button } from "@/components/ui/button";
import { Field, SecretBlock, Section } from "@/components/ui/field";
import {
  useCurrentProject,
  useOrgSession,
  useOrgSessionSetter,
  useOrganization,
} from "@/components/org-shell";
import {
  ApiError,
  assignProjectMember,
  getProject,
  removeProjectMember,
  rotateProjectKey,
} from "@/lib/api";
import { saveProjectSecrets } from "@/lib/session";
import type { Project } from "@/lib/types";

const fieldClass =
  "h-8 min-w-0 flex-1 rounded-md border border-hairline-strong bg-card px-2.5 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

export default function ProjectSettingsPage() {
  const session = useOrgSession();
  const organization = useOrganization();
  const current = useCurrentProject();
  const setSession = useOrgSessionSetter();
  const projectId = current?.projectId;
  const isOwner = organization.role === "owner";
  const [project, setProject] = useState<Project | null>(null);
  const [apiKey, setApiKey] = useState(current?.apiKey ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);

  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }
    const id = projectId;
    let cancelled = false;
    async function load() {
      try {
        const next = await getProject(
          session.organizationId,
          id,
          session.dashboardToken,
        );
        if (!cancelled) {
          setProject(next);
          setError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : "Could not load settings.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [projectId, session.dashboardToken, session.organizationId]);

  if (!current || !projectId) {
    return <ErrorBanner message="This project is not in the current team." />;
  }

  const activeProjectId = projectId;

  async function rotate() {
    setRotating(true);
    setError(null);
    try {
      const next = await rotateProjectKey(
        session.organizationId,
        activeProjectId,
        session.dashboardToken,
      );
      setProject(next);
      if (next.apiKey) {
        const stored = {
          projectId: next.id,
          name: next.name,
          ingestUrl: next.ingestUrl,
          apiKeyPrefix: next.apiKeyPrefix,
          apiKey: next.apiKey,
        };
        setApiKey(next.apiKey);
        saveProjectSecrets(session.organizationId, stored);
        setSession({
          ...session,
          projects: {
            ...session.projects,
            [next.id]: stored,
          },
        });
        setRevealed(true);
      }
      setConfirmRotate(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not rotate the API key.");
    } finally {
      setRotating(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-md bg-secondary" />
        <div className="h-40 animate-pulse rounded-xl bg-secondary" />
        <div className="h-40 animate-pulse rounded-xl bg-secondary" />
      </div>
    );
  }

  if (error && !project) {
    return <ErrorBanner message={error} />;
  }

  const ingestUrl = project?.ingestUrl ?? current.ingestUrl;
  const prefix = project?.apiKeyPrefix ?? current.apiKeyPrefix;

  return (
    <div className="animate-rise">
      <PageHeader title="Settings" description="Ingest credentials and who can see this project." />
      {error ? (
        <div className="mb-4">
          <ErrorBanner message={error} />
        </div>
      ) : null}

      <div className="glass-panel rounded-xl px-5 py-2">
        <Section
          title="Ingest"
          description="POST JSON with the API key as a Bearer token."
          action={<CopyButton value={ingestUrl} />}
        >
          <SecretBlock value={ingestUrl} />
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                API key
              </p>
              {apiKey ? <CopyButton value={apiKey} /> : null}
            </div>
            <SecretBlock
              value={apiKey || `${prefix}...`}
              masked={Boolean(apiKey) && !revealed}
            />
            <div className="mt-3 flex flex-col items-start gap-2">
              {!apiKey ? (
                <p className="text-sm text-muted-foreground">
                  Rotate to copy a new key in this browser.
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {apiKey ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setRevealed((value) => !value)}
                  >
                    {revealed ? "Hide" : "Reveal"}
                  </Button>
                ) : null}
                {confirmRotate ? (
                  <>
                    <Button
                      type="button"
                      variant="destructive"
                      size="xs"
                      onClick={() => void rotate()}
                      disabled={rotating}
                    >
                      {rotating ? "Rotating..." : "Confirm rotate"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => setConfirmRotate(false)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setConfirmRotate(true)}
                  >
                    Rotate
                  </Button>
                )}
              </div>
            </div>
          </div>
          <div className="mt-6">
            <Field label="Project ID" value={current.projectId} copy />
          </div>
        </Section>

        {isOwner ? (
          <Section title="People">
            <ul className="divide-y divide-hairline overflow-hidden rounded-lg ring-1 ring-hairline">
              {(project?.members ?? []).length === 0 ? (
                <li className="px-3 py-3 text-sm text-muted-foreground">Nobody is assigned yet.</li>
              ) : (
                (project?.members ?? []).map((member) => (
                  <li key={member.userId} className="flex items-center justify-between gap-3 px-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{member.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        void removeProjectMember(
                          session.organizationId,
                          current.projectId,
                          session.dashboardToken,
                          member.userId,
                        )
                          .then((next) => setProject(next))
                          .catch((caught) =>
                            setError(
                              caught instanceof ApiError
                                ? caught.message
                                : "Could not unassign that person.",
                            ),
                          )
                      }
                    >
                      Unassign
                    </Button>
                  </li>
                ))
              )}
            </ul>
            <AssignForm
              members={organization.members}
              assignedIds={new Set((project?.members ?? []).map((member) => member.userId))}
              onAssign={(userId) =>
                assignProjectMember(
                  session.organizationId,
                  current.projectId,
                  session.dashboardToken,
                  userId,
                ).then((next) => {
                  setProject(next);
                  setError(null);
                })
              }
              onError={setError}
            />
          </Section>
        ) : null}

        <Section title="Setup">
          <SetupSnippet ingestUrl={ingestUrl} apiKey={apiKey || undefined} />
        </Section>
      </div>
    </div>
  );
}

function AssignForm({
  members,
  assignedIds,
  onAssign,
  onError,
}: {
  members: { userId: string; name: string; email: string; role: string }[];
  assignedIds: Set<string>;
  onAssign: (userId: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const available = members.filter((member) => !assignedIds.has(member.userId));
  const [userId, setUserId] = useState(available[0]?.userId ?? "");
  const selected = available.some((member) => member.userId === userId)
    ? userId
    : (available[0]?.userId ?? "");
  const [submitting, setSubmitting] = useState(false);

  if (available.length === 0) {
    return (
      <p className="mt-4 text-sm text-muted-foreground">
        Everyone on the team is already assigned, or you still need to invite someone.
      </p>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!selected) {
          return;
        }
        setSubmitting(true);
        void onAssign(selected)
          .catch((caught) =>
            onError(
              caught instanceof ApiError ? caught.message : "Could not assign that person.",
            ),
          )
          .finally(() => setSubmitting(false));
      }}
      className="mt-4 flex flex-col gap-2 sm:flex-row"
    >
      <select
        value={selected}
        onChange={(event) => setUserId(event.target.value)}
        className={fieldClass}
      >
        {available.map((member) => (
          <option key={member.userId} value={member.userId}>
            {member.name} ({member.email})
          </option>
        ))}
      </select>
      <Button type="submit" disabled={submitting}>
        {submitting ? "Assigning..." : "Assign"}
      </Button>
    </form>
  );
}
