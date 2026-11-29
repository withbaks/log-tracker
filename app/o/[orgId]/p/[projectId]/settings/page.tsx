"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BellIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CodeIcon,
  EyeIcon,
  UserPlusIcon,
} from "lucide-react";
import { ErrorBanner } from "@/components/error-banner";
import { PageHeader } from "@/components/layout/page-header";
import {
  AddAlertSheet,
  AlertDestinationSheet,
  type AlertDestinationInput,
} from "@/components/alert-sheets";
import {
  AssignedMemberSheet,
  AssignSheet,
  IngestKeySheet,
  ReadKeySheet,
  SetupSheet,
} from "@/components/project-settings-sheets";
import { ConfirmSheet } from "@/components/team-sheets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CredentialCell, CredentialStrip } from "@/components/ui/credential-strip";
import { ProjectSettingsSkeleton } from "@/components/layout/skeletons";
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
  createAlertDestination,
  createReadKey,
  getProject,
  getProjectAlerts,
  removeAlertDestination,
  testAlertDestination,
  removeProjectMember,
  revokeReadKey,
  rotateProjectKey,
  updateAlertRule,
  updateProjectMember,
} from "@/lib/api";
import { initials } from "@/lib/initials";
import { saveProjectSecrets } from "@/lib/session";
import { formatRelative } from "@/lib/time";
import { API_URL } from "@/lib/api";
import { channelLabel, ruleCopy } from "@/lib/alerts";
import type {
  Project,
  ProjectAlerts,
  ProjectMember,
  ProjectRole,
} from "@/lib/types";

const PEOPLE_PAGE_SIZE = 8;

type SheetKind =
  | "key"
  | "read-key"
  | "assign"
  | "member"
  | "setup"
  | "alerts"
  | "destination"
  | null;
type NestedKind =
  | "rotate"
  | "unassign"
  | "remove-alert"
  | "replace-read-key"
  | "revoke-read-key"
  | null;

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
  const [alerts, setAlerts] = useState<ProjectAlerts | null>(null);
  const [selectedDestinationId, setSelectedDestinationId] = useState<string | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  // Shown once after creation; never stored in the browser.
  const [newReadKey, setNewReadKey] = useState("");

  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }
    const id = projectId;
    let cancelled = false;
    async function load() {
      try {
        const [next, nextAlerts] = await Promise.all([
          getProject(session.organizationId, id, session.dashboardToken),
          getProjectAlerts(session.organizationId, id, session.dashboardToken).catch(
            () => null,
          ),
        ]);
        if (!cancelled) {
          setProject(next);
          if (nextAlerts) {
            setAlerts(nextAlerts);
          }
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
  const selectedDestination = useMemo(
    () =>
      alerts?.destinations.find((item) => item.id === selectedDestinationId) ?? null,
    [alerts, selectedDestinationId],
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
  const hasDestinations = (alerts?.destinations.length ?? 0) > 0;
  const visibleRules = alerts?.rules ?? [];
  const enabledRuleCount = visibleRules.filter((rule) => rule.enabled).length;
  const showPeopleSearch = members.length > PEOPLE_PAGE_SIZE;
  const showPeoplePager = pageCount > 1;

  function closeSheets() {
    setNewReadKey("");
    setSheet(null);
    setNested(null);
    setSelectedUserId(null);
    setSelectedDestinationId(null);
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

  async function makeReadKey() {
    if (!projectId) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await createReadKey(session.organizationId, projectId, session.dashboardToken);
      setNewReadKey(next.newReadKey ?? "");
      setProject({ ...next, newReadKey: undefined });
      setNested(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create a read key.");
    } finally {
      setBusy(false);
    }
  }

  async function dropReadKey() {
    if (!projectId) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await revokeReadKey(session.organizationId, projectId, session.dashboardToken);
      setProject(next);
      setNewReadKey("");
      setNested(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not revoke the read key.");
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

  async function addDestination(input: AlertDestinationInput) {
    if (!projectId) {
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      await createAlertDestination(
        session.organizationId,
        projectId,
        session.dashboardToken,
        input,
      );
      const next = await getProjectAlerts(
        session.organizationId,
        projectId,
        session.dashboardToken,
      );
      setAlerts(next);
      return true;
    } catch (caught) {
        setError(
        caught instanceof ApiError ? caught.message : "Could not save that destination.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function testDestination() {
    if (!projectId || !selectedDestination) {
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      await testAlertDestination(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selectedDestination.id,
      );
      return true;
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not send that test ping.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function removeDestination() {
    if (!projectId || !selectedDestination) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await removeAlertDestination(
        session.organizationId,
        projectId,
        session.dashboardToken,
        selectedDestination.id,
      );
      setAlerts(next);
      closeSheets();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not remove that destination.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function toggleRule(kind: string, enabled: boolean, threshold?: number) {
    if (!projectId) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await updateAlertRule(
        session.organizationId,
        projectId,
        session.dashboardToken,
        kind,
        { enabled, threshold },
      );
      setAlerts(next);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not update that rule.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <ProjectSettingsSkeleton />;
  }

  if (error && !project) {
    return <ErrorBanner message={error} />;
  }

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title="Settings"
        description="Ingest, alerts, and who can see this project."
        actions={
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
        }
      />

      <CredentialStrip columns={3}>
        <CredentialCell label="Ingest URL" value={ingestUrl} copyLabel="Copy ingest URL" />
        <CredentialCell
          label="API key"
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
          value={current.projectId}
          copyLabel="Copy project ID"
        />
      </CredentialStrip>

      {canManage ? (
        <section className="glass-panel overflow-hidden rounded-xl">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setNested(null);
              setSheet("read-key");
            }}
            className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30"
          >
            <EyeIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-foreground">Read key</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {project?.readKey
                  ? `${project.readKey.prefix}... · ${
                      project.readKey.lastUsedAt
                        ? `used ${formatRelative(project.readKey.lastUsedAt)}`
                        : "never used"
                    }`
                  : "Let CI or a review bot read logs and stats, without signing in."}
              </span>
            </span>
            {project?.readKey ? (
              <Badge variant="secondary">Active</Badge>
            ) : (
              <span className="text-xs font-medium text-foreground">Create</span>
            )}
            <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground/50" aria-hidden="true" />
          </button>
        </section>
      ) : null}

      {canManage ? (
        <section className="glass-panel overflow-hidden rounded-xl">
          <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Alerts</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Ping Discord, Slack, or WhatsApp.
              </p>
            </div>
            {hasDestinations ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setError(null);
                  setNested(null);
                  setSheet("alerts");
                }}
              >
                <BellIcon aria-hidden="true" className="size-3.5" />
                Add
              </Button>
            ) : null}
          </div>
          {!hasDestinations ? (
            <EmptyState
              compact
              icon={BellIcon}
              title="No destination yet"
              description="Add a channel. You can pick when to ping after that."
              actions={
                <Button
                  size="sm"
                  onClick={() => {
                    setError(null);
                    setNested(null);
                    setSheet("alerts");
                  }}
                >
                  Add destination
                </Button>
              }
            />
          ) : (
            <>
              <ul className="divide-y divide-hairline">
                {alerts?.destinations.map((destination) => (
                  <li key={destination.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setNested(null);
                        setSelectedDestinationId(destination.id);
                        setSheet("destination");
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-foreground">
                          {channelLabel(destination.kind)}
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                          {destination.urlPrefix}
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
              <div className="border-t border-hairline">
                <button
                  type="button"
                  aria-expanded={rulesOpen}
                  aria-controls="alert-rules"
                  onClick={() => setRulesOpen((open) => !open)}
                  className="flex w-full items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/30"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">When to ping</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {enabledRuleCount} of {visibleRules.length} on
                    </span>
                  </span>
                  <ChevronDownIcon
                    className={`size-3.5 shrink-0 text-muted-foreground/50 transition-transform ${
                      rulesOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {rulesOpen ? (
                  <ul
                    id="alert-rules"
                    className="divide-y divide-hairline border-t border-hairline"
                  >
                    {visibleRules.map((rule) => {
                      const copy = ruleCopy(rule);
                      return (
                        <li key={rule.kind} className="flex items-center gap-3 px-4 py-2.5">
                          <label className="flex min-w-0 flex-1 items-center gap-2.5">
                            <input
                              type="checkbox"
                              className="size-4 rounded border-hairline-strong"
                              checked={rule.enabled}
                              disabled={busy || !alerts}
                              title={copy.hint}
                              onChange={(event) =>
                                void toggleRule(
                                  rule.kind,
                                  event.target.checked,
                                  rule.threshold,
                                )
                              }
                            />
                            <span className="truncate text-sm text-foreground">{copy.label}</span>
                          </label>
                          <label className="flex shrink-0 items-center gap-1.5">
                            <span className="sr-only">{copy.hint}</span>
                            <input
                              type="number"
                              min={1}
                              defaultValue={rule.threshold}
                              key={`${rule.kind}:${rule.threshold}`}
                              disabled={busy || !alerts}
                              aria-label={`${copy.label} threshold`}
                              onBlur={(event) => {
                                const next = Number(event.target.value);
                                if (
                                  !Number.isFinite(next) ||
                                  next < 1 ||
                                  next === rule.threshold
                                ) {
                                  return;
                                }
                                void toggleRule(rule.kind, rule.enabled, next);
                              }}
                              className="h-8 w-16 rounded-md border border-hairline-strong bg-card px-2 font-mono text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                            />
                            <span className="w-10 font-mono text-[11px] text-muted-foreground">
                              {copy.unit}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            </>
          )}
        </section>
      ) : null}

      {canManage ? (
        <section className="glass-panel overflow-hidden rounded-xl">
          <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">People</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Open someone to change their role.
              </p>
            </div>
            {members.length > 0 ? (
              <Button
                size="sm"
                variant="outline"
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
          {showPeopleSearch ? (
            <div className="border-b border-hairline px-4 py-2.5">
              <SearchField
                compact
                value={query}
                onChange={setQuery}
                placeholder="Search assigned people"
                aria-label="Search assigned people"
              />
            </div>
          ) : null}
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
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30 focus-visible:outline-none"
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
          {showPeoplePager ? (
            <div className="flex items-center justify-between gap-3 border-t border-hairline px-4 py-2.5">
              <p className="font-mono text-[11px] text-muted-foreground">
                {rangeStart}–{rangeEnd} of {filteredMembers.length}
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
          ) : null}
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

      {sheet === "read-key" ? (
        <ReadKeySheet
          newKey={newReadKey}
          info={project?.readKey ?? null}
          organizationId={session.organizationId}
          projectId={projectId}
          apiUrl={API_URL}
          busy={busy}
          error={nested ? null : error}
          nestedOpen={nested === "replace-read-key" || nested === "revoke-read-key"}
          onClose={closeSheets}
          onCreate={() => void makeReadKey()}
          onReplace={() => {
            setError(null);
            setNested("replace-read-key");
          }}
          onRevoke={() => {
            setError(null);
            setNested("revoke-read-key");
          }}
        />
      ) : null}

      {nested === "replace-read-key" ? (
        <ConfirmSheet
          eyebrow="Read key"
          title="Replace the read key?"
          description="The current key stops working immediately. Update anything that uses it, such as CI secrets, with the new one."
          confirmLabel="Replace key"
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onConfirm={() => void makeReadKey()}
        />
      ) : null}

      {nested === "revoke-read-key" ? (
        <ConfirmSheet
          eyebrow="Read key"
          title="Revoke the read key?"
          description="Tools using it lose access to logs and stats right away. You can create a new key later."
          confirmLabel="Revoke key"
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onConfirm={() => void dropReadKey()}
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

      {sheet === "alerts" ? (
        <AddAlertSheet
          busy={busy}
          error={error}
          onClose={closeSheets}
          onSave={addDestination}
        />
      ) : null}

      {sheet === "destination" && selectedDestination ? (
        <AlertDestinationSheet
          kind={selectedDestination.kind}
          urlPrefix={selectedDestination.urlPrefix}
          busy={busy}
          error={nested ? null : error}
          nestedOpen={nested === "remove-alert"}
          onClose={closeSheets}
          onTest={testDestination}
          onRemove={() => {
            setError(null);
            setNested("remove-alert");
          }}
        />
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

      {nested === "remove-alert" && selectedDestination ? (
        <ConfirmSheet
          eyebrow="Alerts"
          title="Remove this destination?"
          description="ProdTruth will stop posting to this channel."
          confirmLabel="Remove"
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onConfirm={() => void removeDestination()}
        />
      ) : null}
    </div>
  );
}
