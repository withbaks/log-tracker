"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CodeIcon,
  UserPlusIcon,
} from "lucide-react";
import { ErrorBanner } from "@/components/error-banner";
import { PageHeader } from "@/components/layout/page-header";
import {
  AssignedMemberSheet,
  AssignSheet,
  IngestKeySheet,
  SetupSheet,
} from "@/components/project-settings-sheets";
import { ConfirmSheet } from "@/components/team-sheets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CredentialCell, CredentialStrip } from "@/components/ui/credential-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchField } from "@/components/ui/search-field";
import {
  useCurrentProject,
  useCurrentUser,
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
  updateProjectMember,
} from "@/lib/api";
import { initials } from "@/lib/initials";
import { saveProjectSecrets } from "@/lib/session";
import type { Project, ProjectMember, ProjectRole } from "@/lib/types";

const PEOPLE_PAGE_SIZE = 8;

type SheetKind = "key" | "assign" | "member" | "setup" | null;
type NestedKind = "rotate" | "unassign" | null;

export default function ProjectSettingsPage() {
  const session = useOrgSession();
  const organization = useOrganization();
  const user = useCurrentUser();
  const current = useCurrentProject();
  const setSession = useOrgSessionSetter();
  const projectId = current?.projectId;
  const isOwner = organization.role === "owner";
  const [project, setProject] = useState<Project | null>(null);
  const [apiKey, setApiKey] = useState(current?.apiKey ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [nested, setNested] = useState<NestedKind>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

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

  const members = project?.members ?? [];
  const selectedMember = useMemo(
    () => members.find((member) => member.userId === selectedUserId) ?? null,
    [members, selectedUserId],
  );
  const available = useMemo(
    () =>
      organization.members.filter(
        (member) => !members.some((assigned) => assigned.userId === member.userId),
      ),
    [members, organization.members],
  );
  const canManage =
    isOwner || members.some((member) => member.userId === user.userId && member.role === "admin");
  const filteredMembers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return members;
    }
    return members.filter((member) =>
      `${member.name} ${member.email} ${member.role}`.toLowerCase().includes(needle),
    );
  }, [members, query]);

  useEffect(() => {
    setPage(0);
  }, [query]);

  const pageCount = Math.max(1, Math.ceil(filteredMembers.length / PEOPLE_PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pagedMembers = filteredMembers.slice(
    safePage * PEOPLE_PAGE_SIZE,
    (safePage + 1) * PEOPLE_PAGE_SIZE,
  );
  const rangeStart = filteredMembers.length === 0 ? 0 : safePage * PEOPLE_PAGE_SIZE + 1;
  const rangeEnd = Math.min(filteredMembers.length, (safePage + 1) * PEOPLE_PAGE_SIZE);

  if (!current || !projectId) {
    return <ErrorBanner message="This project is not in the current team." />;
  }

  const ingestUrl = project?.ingestUrl ?? current.ingestUrl;
  const prefix = project?.apiKeyPrefix ?? current.apiKeyPrefix;

  function closeSheets() {
    setSheet(null);
    setNested(null);
    setSelectedUserId(null);
    setError(null);
  }

  function openMember(member: ProjectMember) {
    setError(null);
    setNested(null);
    setSelectedUserId(member.userId);
    setSheet("member");
  }

  async function rotate() {
    if (!projectId) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await rotateProjectKey(
        session.organizationId,
        projectId,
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
      setNested(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not rotate the API key.");
    } finally {
      setBusy(false);
    }
  }

  async function assign(userId: string, role: ProjectRole) {
    if (!projectId) {
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await assignProjectMember(
        session.organizationId,
        projectId,
        session.dashboardToken,
        userId,
        role,
      );
      setProject(next);
      closeSheets();
      return true;
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not assign that person.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function unassign() {
    if (!selectedMember || !projectId) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await removeProjectMember(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selectedMember.userId,
      );
      setProject(next);
      closeSheets();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not unassign that person.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function saveRole(role: ProjectRole) {
    if (!projectId || !selectedMember) {
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await updateProjectMember(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selectedMember.userId,
        role,
      );
      setProject(next);
      return true;
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not update that role.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-40 animate-pulse rounded-md bg-secondary" />
        <div className="h-10 animate-pulse rounded-xl bg-secondary" />
        <div className="h-48 animate-pulse rounded-xl bg-secondary" />
      </div>
    );
  }

  if (error && !project) {
    return <ErrorBanner message={error} />;
  }

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title="Settings"
        description="Credentials, who can see this project, and how to send logs."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setError(null);
                setNested(null);
                setSheet("setup");
              }}
            >
              <CodeIcon aria-hidden="true" className="size-3.5" />
              Setup
            </Button>
            {canManage ? (
              <Button
                size="sm"
                onClick={() => {
                  setError(null);
                  setNested(null);
                  setSheet("assign");
                }}
              >
                <UserPlusIcon aria-hidden="true" className="size-3.5" />
                Assign
              </Button>
            ) : null}
          </div>
        }
      />

      <CredentialStrip columns={3}>
        <CredentialCell
          label="Ingest URL"
          hint="POST logs here from your app"
          value={ingestUrl}
          copyLabel="Copy ingest URL"
        />
        <CredentialCell
          label="API key"
          hint="Send as a Bearer token with every request"
          value={apiKey}
          display={
            apiKey
              ? revealed
                ? apiKey
                : `${apiKey.slice(0, 12)}${"•".repeat(8)}`
              : `${prefix}...`
          }
          copyLabel="Copy API key"
          openLabel="Open API key"
          onOpen={() => {
            setError(null);
            setNested(null);
            setSheet("key");
          }}
        />
        <CredentialCell
          label="Project ID"
          hint="This project's id in snippets and the API"
          value={current.projectId}
          copyLabel="Copy project ID"
        />
      </CredentialStrip>

      {canManage ? (
        <section className="glass-panel overflow-hidden rounded-xl">
          <div className="space-y-3 border-b border-hairline px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">People</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Open someone to change their role. Admins can manage this project.
              </p>
            </div>
            <SearchField
              compact
              value={query}
              onChange={setQuery}
              placeholder="Search assigned people"
              aria-label="Search assigned people"
            />
          </div>
          {members.length === 0 ? (
            <EmptyState
              compact
              icon={UserPlusIcon}
              title="Nobody assigned"
              description="Assign someone from the team to let them read these logs."
              actions={
                <Button
                  size="sm"
                  onClick={() => {
                    setError(null);
                    setNested(null);
                    setSheet("assign");
                  }}
                >
                  <UserPlusIcon aria-hidden="true" className="size-3.5" />
                  Assign
                </Button>
              }
            />
          ) : pagedMembers.length === 0 ? (
            <EmptyState
              compact
              icon={UserPlusIcon}
              title="No matching people"
              description="Clear search to see everyone assigned."
            />
          ) : (
            <ul className="divide-y divide-hairline">
              {pagedMembers.map((member) => (
                <li key={member.userId}>
                  <button
                    type="button"
                    onClick={() => openMember(member)}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/30 focus-visible:outline-none"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-card font-mono text-[11px] font-semibold ring-1 ring-hairline">
                      {initials(member.name, member.email)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {member.name}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                        {member.email}
                      </span>
                    </span>
                    <Badge variant="outline" className="shrink-0 rounded-sm capitalize">
                      {member.role ?? "member"}
                    </Badge>
                    <ChevronRightIcon
                      className="size-3.5 shrink-0 text-muted-foreground/50"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-hairline px-4 py-2.5">
            <p className="font-mono text-[11px] text-muted-foreground">
              {filteredMembers.length === 0
                ? "0 assigned"
                : `${rangeStart}–${rangeEnd} of ${filteredMembers.length}`}
            </p>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="Previous page"
                disabled={safePage <= 0}
                onClick={() => setPage((currentPage) => Math.max(0, currentPage - 1))}
              >
                <ChevronLeftIcon aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="Next page"
                disabled={safePage >= pageCount - 1}
                onClick={() =>
                  setPage((currentPage) => Math.min(pageCount - 1, currentPage + 1))
                }
              >
                <ChevronRightIcon aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          Ask a team owner or project admin if you need the ingest key rotated or someone assigned.
        </p>
      )}

      {sheet === "key" ? (
        <IngestKeySheet
          apiKey={apiKey}
          prefix={prefix}
          ingestUrl={ingestUrl}
          revealed={revealed}
          busy={busy}
          error={nested ? null : error}
          nestedOpen={nested === "rotate"}
          canRotate={canManage}
          onClose={closeSheets}
          onReveal={() => setRevealed((value) => !value)}
          onRotate={() => {
            setError(null);
            setNested("rotate");
          }}
        />
      ) : null}

      {sheet === "assign" ? (
        <AssignSheet
          members={available}
          busy={busy}
          error={error}
          onClose={closeSheets}
          onAssign={assign}
        />
      ) : null}

      {sheet === "member" && selectedMember ? (
        <AssignedMemberSheet
          member={selectedMember}
          canManage={canManage}
          busy={busy}
          error={nested ? null : error}
          nestedOpen={nested === "unassign"}
          onClose={closeSheets}
          onUnassign={() => {
            setError(null);
            setNested("unassign");
          }}
          onSaveRole={saveRole}
        />
      ) : null}

      {sheet === "setup" ? (
        <SetupSheet ingestUrl={ingestUrl} apiKey={apiKey || undefined} onClose={closeSheets} />
      ) : null}

      {nested === "rotate" ? (
        <ConfirmSheet
          eyebrow="API key"
          title="Rotate this key?"
          description="The old key stops working immediately. Update your app before you rotate, or ingest will fail."
          confirmLabel="Rotate key"
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onConfirm={() => void rotate()}
        />
      ) : null}

      {nested === "unassign" && selectedMember ? (
        <ConfirmSheet
          eyebrow="Assigned"
          title={`Unassign ${selectedMember.name}?`}
          description="They will no longer see this project in the dashboard."
          confirmLabel="Unassign"
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onConfirm={() => void unassign()}
        />
      ) : null}
    </div>
  );
}
