"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, UserPlusIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { CredentialCell, CredentialStrip } from "@/components/ui/credential-strip";
import {
  ConfirmSheet,
  InviteSheet,
  JoinKeySheet,
  MemberSheet,
  PendingInviteSheet,
  type ProjectAccessDraft,
} from "@/components/team-sheets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchField } from "@/components/ui/search-field";
import {
  useCurrentUser,
  useOrgRefresh,
  useOrgSession,
  useOrgSessionSetter,
  useOrganization,
} from "@/components/org-shell";
import {
  ApiError,
  inviteOrganizationMember,
  removeOrganizationInvite,
  removeOrganizationMember,
  rotateOrganizationKey,
  updateOrganizationInvite,
  updateOrganizationMember,
} from "@/lib/api";
import { initials } from "@/lib/initials";
import { saveOrgSession } from "@/lib/session";
import type { OrgInvite, OrgMember, OrgRole, ProjectAccess } from "@/lib/types";
import { cn } from "cn";

const PEOPLE_PAGE_SIZE = 8;

type PeopleFilter = "all" | "owner" | "member" | "waiting";

type PersonRow =
  | { kind: "member"; key: string; member: OrgMember }
  | { kind: "invite"; key: string; invite: OrgInvite };

type SheetKind = "invite" | "member" | "pending" | "join-key" | null;
type NestedKind = "rotate" | "remove" | "cancel-invite" | null;

export default function TeamSettingsPage() {
  const session = useOrgSession();
  const organization = useOrganization();
  const user = useCurrentUser();
  const setSession = useOrgSessionSetter();
  const refresh = useOrgRefresh();
  const [accessKey, setAccessKey] = useState(session.accessKey ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [nested, setNested] = useState<NestedKind>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [selectedInviteId, setSelectedInviteId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [peopleFilter, setPeopleFilter] = useState<PeopleFilter>("all");
  const [page, setPage] = useState(0);
  const isOwner = organization.role === "owner";
  const prefix = organization.accessKeyPrefix || session.accessKeyPrefix;

  const selectedMember = useMemo(
    () => organization.members.find((member) => member.userId === selectedMemberId) ?? null,
    [organization.members, selectedMemberId],
  );
  const selectedInvite = useMemo(
    () => organization.invites.find((invite) => invite.id === selectedInviteId) ?? null,
    [organization.invites, selectedInviteId],
  );

  function closeSheets() {
    setSheet(null);
    setNested(null);
    setSelectedMemberId(null);
    setSelectedInviteId(null);
    setError(null);
  }

  function openMember(member: OrgMember) {
    setError(null);
    setNested(null);
    setSelectedMemberId(member.userId);
    setSheet("member");
  }

  function openInvitePending(invite: OrgInvite) {
    setError(null);
    setNested(null);
    setSelectedInviteId(invite.id);
    setSheet("pending");
  }

  async function rotate() {
    setBusy(true);
    setError(null);
    try {
      const next = await rotateOrganizationKey(
        session.organizationId,
        session.dashboardToken,
      );
      if (next.accessKey) {
        const updated = {
          ...session,
          accessKey: next.accessKey,
          accessKeyPrefix: next.accessKeyPrefix,
        };
        setAccessKey(next.accessKey);
        saveOrgSession(updated);
        setSession(updated);
        setRevealed(true);
      }
      await refresh();
      setNested(null);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not rotate the access key.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function invite(email: string, role: OrgRole, projects: ProjectAccessDraft[]) {
    setBusy(true);
    setError(null);
    try {
      await inviteOrganizationMember(
        session.organizationId,
        session.dashboardToken,
        email,
        role,
        projects,
      );
      await refresh();
      return true;
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not invite that person.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function removeMember() {
    if (!selectedMember) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await removeOrganizationMember(
        session.organizationId,
        session.dashboardToken,
        selectedMember.userId,
      );
      await refresh();
      closeSheets();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not remove that member.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function saveMember(role: OrgRole, projects: ProjectAccessDraft[]) {
    if (!selectedMember) {
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      await updateOrganizationMember(
        session.organizationId,
        session.dashboardToken,
        selectedMember.userId,
        role,
        projects,
      );
      await refresh();
      return true;
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not update that member.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveInvite(role: OrgRole, projects: ProjectAccessDraft[]) {
    if (!selectedInvite) {
      return false;
    }
    setBusy(true);
    setError(null);
    try {
      await updateOrganizationInvite(
        session.organizationId,
        session.dashboardToken,
        selectedInvite.id,
        { role, projects },
      );
      await refresh();
      return true;
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not update that invite.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function cancelInvite() {
    if (!selectedInvite) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await removeOrganizationInvite(
        session.organizationId,
        session.dashboardToken,
        selectedInvite.id,
      );
      await refresh();
      closeSheets();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not cancel that invite.",
      );
    } finally {
      setBusy(false);
    }
  }

  const waiting = organization.invites.length;
  const peopleRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const members: PersonRow[] = organization.members.map((member) => ({
      kind: "member",
      key: `member-${member.userId}`,
      member,
    }));
    const invites: PersonRow[] = isOwner
      ? organization.invites.map((invite) => ({
          kind: "invite",
          key: `invite-${invite.id}`,
          invite,
        }))
      : [];
    const rows = [...members, ...invites].filter((row) => {
      if (peopleFilter === "waiting" && row.kind !== "invite") {
        return false;
      }
      if (peopleFilter === "owner" && !(row.kind === "member" && row.member.role === "owner")) {
        return false;
      }
      if (peopleFilter === "member" && !(row.kind === "member" && row.member.role === "member")) {
        return false;
      }
      if (!needle) {
        return true;
      }
      if (row.kind === "member") {
        const hay = `${row.member.name} ${row.member.email} ${row.member.role}`.toLowerCase();
        return hay.includes(needle);
      }
      return `${row.invite.email} ${row.invite.role ?? "member"}`.toLowerCase().includes(needle);
    });
    rows.sort((left, right) => {
      if (left.kind !== right.kind) {
        return left.kind === "member" ? -1 : 1;
      }
      if (left.kind === "member" && right.kind === "member") {
        if (left.member.role !== right.member.role) {
          return left.member.role === "owner" ? -1 : 1;
        }
        return left.member.name.localeCompare(right.member.name);
      }
      if (left.kind === "invite" && right.kind === "invite") {
        return left.invite.email.localeCompare(right.invite.email);
      }
      return 0;
    });
    return rows;
  }, [
    isOwner,
    organization.invites,
    organization.members,
    peopleFilter,
    query,
  ]);

  useEffect(() => {
    setPage(0);
  }, [peopleFilter, query]);

  const pageCount = Math.max(1, Math.ceil(peopleRows.length / PEOPLE_PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pagedRows = peopleRows.slice(
    safePage * PEOPLE_PAGE_SIZE,
    (safePage + 1) * PEOPLE_PAGE_SIZE,
  );
  const rangeStart = peopleRows.length === 0 ? 0 : safePage * PEOPLE_PAGE_SIZE + 1;
  const rangeEnd = Math.min(peopleRows.length, (safePage + 1) * PEOPLE_PAGE_SIZE);

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title="Team"
        description="People who can see this team's projects, plus how they join."
        badge={
          <Badge variant="outline" className="rounded-sm font-mono text-[11px]">
            {organization.members.length} member
            {organization.members.length === 1 ? "" : "s"}
          </Badge>
        }
        actions={
          isOwner ? (
            <Button
              size="sm"
              onClick={() => {
                setError(null);
                setNested(null);
                setSheet("invite");
              }}
            >
              <UserPlusIcon aria-hidden="true" className="size-3.5" />
              Invite
            </Button>
          ) : null
        }
      />

      {isOwner ? (
        <CredentialStrip columns={2}>
          <CredentialCell
            label="Join key"
            hint="Share this so people can join the team"
            value={accessKey}
            display={
              accessKey
                ? revealed
                  ? accessKey
                  : `${accessKey.slice(0, 12)}${"•".repeat(8)}`
                : `${prefix}...`
            }
            copyLabel="Copy join key"
            openLabel="Open join key"
            onOpen={() => {
              setError(null);
              setNested(null);
              setSheet("join-key");
            }}
          />
          <CredentialCell
            label="Team ID"
            hint="Stable id for this team in the API"
            value={session.organizationId}
            copyLabel="Copy team ID"
          />
        </CredentialStrip>
      ) : null}

      <section className="glass-panel overflow-hidden rounded-xl">
        <div className="space-y-3 border-b border-hairline px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">People</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Search, then open someone to change their role or projects.
            </p>
          </div>
          <SearchField
            compact
            value={query}
            onChange={setQuery}
            placeholder="Search name or email"
            aria-label="Search people"
          />
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", "All"],
                ["owner", "Owners"],
                ["member", "Members"],
                ...(isOwner ? ([["waiting", "Waiting"]] as const) : []),
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPeopleFilter(id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium",
                  peopleFilter === id
                    ? "bg-card text-foreground ring-1 ring-hairline"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {organization.members.length === 0 && waiting === 0 ? (
          <EmptyState
            compact
            icon={UserPlusIcon}
            title="No members yet"
            description="Invite someone to collaborate on this team."
            actions={
              isOwner ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setError(null);
                    setNested(null);
                    setSheet("invite");
                  }}
                >
                  <UserPlusIcon aria-hidden="true" className="size-3.5" />
                  Invite
                </Button>
              ) : null
            }
          />
        ) : pagedRows.length === 0 ? (
          <EmptyState
            compact
            icon={UserPlusIcon}
            title="No matching people"
            description="Clear search or pick a different filter."
          />
        ) : (
          <ul className="divide-y divide-hairline">
            {pagedRows.map((row) =>
              row.kind === "member" ? (
                <li key={row.key}>
                  <button
                    type="button"
                    onClick={() => openMember(row.member)}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/30 focus-visible:bg-muted/30 focus-visible:outline-none"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-card font-mono text-[11px] font-semibold text-foreground ring-1 ring-hairline">
                      {initials(row.member.name, row.member.email)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {row.member.name}
                        </span>
                        {row.member.userId === user.userId ? (
                          <span className="font-mono text-[10px] text-muted-foreground">you</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                        {row.member.email}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {projectSummary(row.member.role, row.member.projects)}
                      </span>
                    </span>
                    <Badge variant="outline" className="shrink-0 rounded-sm capitalize">
                      {row.member.role}
                    </Badge>
                    <ChevronRightIcon
                      className="size-3.5 shrink-0 text-muted-foreground/50"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ) : (
                <li key={row.key}>
                  <button
                    type="button"
                    onClick={() => openInvitePending(row.invite)}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/30 focus-visible:outline-none"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-well font-mono text-[11px] text-muted-foreground ring-1 ring-hairline">
                      @
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-sm text-foreground">
                        {row.invite.email}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        Invite sent · {projectSummary(row.invite.role ?? "member", row.invite.projects)}
                      </span>
                    </span>
                    <Badge variant="outline" className="shrink-0 rounded-sm capitalize">
                      {row.invite.role ?? "member"}
                    </Badge>
                    <ChevronRightIcon
                      className="size-3.5 shrink-0 text-muted-foreground/50"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ),
            )}
          </ul>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-hairline px-4 py-2.5">
          <p className="font-mono text-[11px] text-muted-foreground">
            {peopleRows.length === 0
              ? "0 people"
              : `${rangeStart}–${rangeEnd} of ${peopleRows.length}`}
            {waiting > 0 ? ` · ${waiting} waiting` : ""}
          </p>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="Previous page"
              disabled={safePage <= 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="Next page"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            >
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>

      {sheet === "invite" ? (
        <InviteSheet
          teamName={organization.name}
          projects={organization.projects}
          busy={busy}
          error={error}
          onClose={closeSheets}
          onInvite={invite}
        />
      ) : null}

      {sheet === "member" && selectedMember ? (
        <MemberSheet
          member={selectedMember}
          projects={organization.projects}
          isSelf={selectedMember.userId === user.userId}
          isOwner={isOwner}
          busy={busy}
          error={nested ? null : error}
          nestedOpen={nested === "remove"}
          onClose={closeSheets}
          onRemove={() => {
            setError(null);
            setNested("remove");
          }}
          onSaveRole={saveMember}
        />
      ) : null}

      {sheet === "pending" && selectedInvite ? (
        <PendingInviteSheet
          invite={selectedInvite}
          projects={organization.projects}
          busy={busy}
          error={nested ? null : error}
          nestedOpen={nested === "cancel-invite"}
          onClose={closeSheets}
          onCancel={() => {
            setError(null);
            setNested("cancel-invite");
          }}
          onSave={saveInvite}
        />
      ) : null}

      {sheet === "join-key" ? (
        <JoinKeySheet
          accessKey={accessKey}
          prefix={prefix}
          revealed={revealed}
          busy={busy}
          error={nested ? null : error}
          nestedOpen={nested === "rotate"}
          onClose={closeSheets}
          onReveal={() => setRevealed((value) => !value)}
          onRotate={() => {
            setError(null);
            setNested("rotate");
          }}
        />
      ) : null}

      {nested === "rotate" ? (
        <ConfirmSheet
          eyebrow="Join key"
          title="Rotate this key?"
          description="The old key stops working immediately. Anyone still using it cannot join."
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

      {nested === "remove" && selectedMember ? (
        <ConfirmSheet
          eyebrow="Member"
          title={`Remove ${selectedMember.name}?`}
          description="They lose access to this team and its projects."
          confirmLabel="Remove"
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onConfirm={() => void removeMember()}
        />
      ) : null}

      {nested === "cancel-invite" && selectedInvite ? (
        <ConfirmSheet
          eyebrow="Invite"
          title="Cancel this invite?"
          description={`${selectedInvite.email} will need a new invite to join.`}
          confirmLabel="Cancel invite"
          busy={busy}
          error={error}
          onBack={() => {
            setError(null);
            setNested(null);
          }}
          onConfirm={() => void cancelInvite()}
        />
      ) : null}
    </div>
  );
}

function projectSummary(role: OrgRole, projects: ProjectAccess[] | undefined) {
  if (role === "owner") {
    return "All projects";
  }
  const list = projects ?? [];
  if (list.length === 0) {
    return "No projects";
  }
  if (list.length === 1) {
    return list[0].name;
  }
  return `${list.length} projects`;
}
