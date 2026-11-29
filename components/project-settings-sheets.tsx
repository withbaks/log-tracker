"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ErrorBanner } from "@/components/error-banner";
import { SetupSnippet } from "@/components/setup-snippet";
import { Button } from "@/components/ui/button";
import { SecretBlock } from "@/components/ui/field";
import { SearchField } from "@/components/ui/search-field";
import {
  SheetBody,
  SheetFooter,
  SheetHeader,
  SideSheet,
} from "@/components/ui/side-sheet";
import { initials } from "@/lib/initials";
import { formatRelative } from "@/lib/time";
import type {
  OrgMember,
  ProjectMember,
  ProjectRole,
  ReadKeyInfo,
} from "@/lib/types";

export const PROJECT_ROLES: { id: ProjectRole; label: string; hint: string }[] = [
  {
    id: "member",
    label: "Member",
    hint: "Can open this project and read its logs.",
  },
  {
    id: "admin",
    label: "Admin",
    hint: "Can rotate the API key, assign people, and change roles.",
  },
];

export function IngestKeySheet({
  apiKey,
  prefix,
  ingestUrl,
  revealed,
  busy,
  error,
  nestedOpen,
  canRotate,
  onClose,
  onReveal,
  onRotate,
}: {
  apiKey: string;
  prefix: string;
  ingestUrl: string;
  revealed: boolean;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  canRotate: boolean;
  onClose: () => void;
  onReveal: () => void;
  onRotate: () => void;
}) {
  return (
    <SideSheet label="API key" onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Ingest"
        title="API key"
        description="POST JSON with this key as a Bearer token. Send success and error events."
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Key
            </p>
            {apiKey ? <CopyButton value={apiKey} /> : null}
          </div>
          <SecretBlock
            value={apiKey || `${prefix}...`}
            masked={Boolean(apiKey) && !revealed}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              URL
            </p>
            <CopyButton value={ingestUrl} />
          </div>
          <p className="break-all font-mono text-[12px] leading-5 text-muted-foreground">
            {ingestUrl}
          </p>
        </div>
        {!apiKey ? (
          <p className="text-sm leading-6 text-muted-foreground">
            This browser does not have the full key. Rotate to copy a new one here.
          </p>
        ) : null}
      </SheetBody>
      <SheetFooter>
        {apiKey ? (
          <Button size="sm" variant="outline" className="flex-1" onClick={onReveal}>
            {revealed ? "Hide" : "Reveal"}
          </Button>
        ) : null}
        {canRotate ? (
          <Button size="sm" variant="destructive" className="flex-1" disabled={busy} onClick={onRotate}>
            Rotate key
          </Button>
        ) : null}
      </SheetFooter>
    </SideSheet>
  );
}

export function ReadKeySheet({
  newKey,
  info,
  organizationId,
  projectId,
  apiUrl,
  busy,
  error,
  nestedOpen,
  onClose,
  onCreate,
  onReplace,
  onRevoke,
}: {
  newKey: string;
  info: ReadKeyInfo | null;
  organizationId: string;
  projectId: string;
  apiUrl: string;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onCreate: () => void;
  onReplace: () => void;
  onRevoke: () => void;
}) {
  const example = `curl -H "Authorization: Bearer ${newKey || "ltr_..."}" \\
  "${apiUrl}/organizations/${organizationId}/projects/${projectId}/logs?level=error"`;
  return (
    <SideSheet label="Read key" onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Read access"
        title="Read key"
        description="Lets a tool read this project's logs and stats. It can't send logs, change settings, or see other projects."
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        {newKey ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                New key
              </p>
              <CopyButton value={newKey} />
            </div>
            <SecretBlock value={newKey} masked={false} />
            <p className="text-sm leading-6 text-muted-foreground">
              Copy it now. ProdTruth stores only a hash, so this is the only time it is shown.
            </p>
          </div>
        ) : info ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Key</dt>
            <dd className="font-mono text-[12px] text-foreground">{info.prefix}...</dd>
            <dt className="text-muted-foreground">Created</dt>
            <dd className="text-foreground">{formatRelative(info.createdAt)}</dd>
            <dt className="text-muted-foreground">Last used</dt>
            <dd className="text-foreground">
              {info.lastUsedAt ? formatRelative(info.lastUsedAt) : "Never"}
            </dd>
          </dl>
        ) : (
          <p className="text-sm leading-6 text-muted-foreground">
            No read key yet. Create one for CI, code review bots, or scripts that need to look at
            production errors. Each project has at most one; replacing it stops the old one.
          </p>
        )}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Example
            </p>
            {newKey ? <CopyButton value={example} /> : null}
          </div>
          <pre className="overflow-x-auto rounded-lg border border-hairline bg-muted/30 p-3 font-mono text-[11.5px] leading-5 text-muted-foreground">
            {example}
          </pre>
          <p className="text-xs leading-5 text-muted-foreground">
            Works for <span className="font-mono">/logs</span>,{" "}
            <span className="font-mono">/logs/:id</span> and{" "}
            <span className="font-mono">/stats</span>.
          </p>
        </div>
      </SheetBody>
      <SheetFooter>
        {info || newKey ? (
          <>
            <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onReplace}>
              Replace key
            </Button>
            <Button size="sm" variant="destructive" className="flex-1" disabled={busy} onClick={onRevoke}>
              Revoke
            </Button>
          </>
        ) : (
          <Button size="sm" className="flex-1" disabled={busy} onClick={onCreate}>
            {busy ? "Creating..." : "Create read key"}
          </Button>
        )}
      </SheetFooter>
    </SideSheet>
  );
}

export function AssignSheet({
  members,
  busy,
  error,
  onClose,
  onAssign,
}: {
  members: OrgMember[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onAssign: (userId: string, role: ProjectRole) => Promise<boolean>;
}) {
  const roleId = useId();
  const [role, setRole] = useState<ProjectRole>("member");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return members;
    }
    return members.filter((member) =>
      `${member.name} ${member.email}`.toLowerCase().includes(needle),
    );
  }, [members, query]);

  return (
    <SideSheet label="Assign someone" onClose={onClose}>
      <SheetHeader
        eyebrow="People"
        title="Assign someone"
        description="Pick a role, then choose someone from the team."
        onClose={onClose}
      />
      <div className="space-y-2 border-b border-hairline px-4 py-3">
        <label htmlFor={roleId} className="text-xs font-medium text-muted-foreground">
          Role
        </label>
        <select
          id={roleId}
          value={role}
          onChange={(event) => setRole(event.target.value as ProjectRole)}
          disabled={busy}
          className="h-9 w-full rounded-md border border-hairline-strong bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          {PROJECT_ROLES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {PROJECT_ROLES.find((item) => item.id === role)?.hint}
        </p>
      </div>
      <div className="border-b border-hairline px-4 py-2.5">
        <SearchField
          compact
          value={query}
          onChange={setQuery}
          placeholder="Search the team"
          aria-label="Search team members to assign"
        />
      </div>
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        {members.length === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">
            Everyone on the team is already assigned, or you still need to invite someone.
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">No matching people.</p>
        ) : (
          <ul className="-mx-4 divide-y divide-hairline">
            {filtered.map((member) => (
              <li key={member.userId}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onAssign(member.userId, role)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/30 disabled:opacity-50"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card font-mono text-[11px] font-semibold ring-1 ring-hairline">
                    {initials(member.name, member.email)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {member.name}
                    </span>
                    <span className="block truncate font-mono text-[11px] text-muted-foreground">
                      {member.email}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </SheetBody>
    </SideSheet>
  );
}

export function AssignedMemberSheet({
  member,
  canManage,
  busy,
  error,
  nestedOpen,
  onClose,
  onUnassign,
  onSaveRole,
}: {
  member: ProjectMember;
  canManage: boolean;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onUnassign: () => void;
  onSaveRole?: (role: ProjectRole) => Promise<boolean>;
}) {
  const roleId = useId();
  const currentRole: ProjectRole = member.role === "admin" ? "admin" : "member";
  const [role, setRole] = useState<ProjectRole>(currentRole);
  const dirty = role !== currentRole;

  useEffect(() => {
    setRole(currentRole);
  }, [currentRole, member.userId]);

  return (
    <SideSheet label={member.name} onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Assigned"
        title={member.name}
        description={member.email}
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="flex items-center gap-3 rounded-xl border border-hairline bg-well/40 px-3 py-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card font-mono text-xs font-semibold ring-1 ring-hairline">
            {initials(member.name, member.email)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{member.name}</p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">{member.email}</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={roleId} className="text-xs font-medium text-muted-foreground">
            Role
          </label>
          {canManage ? (
            <select
              id={roleId}
              value={role}
              onChange={(event) => setRole(event.target.value as ProjectRole)}
              disabled={busy}
              className="h-10 w-full rounded-md border border-hairline-strong bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
            >
              {PROJECT_ROLES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm capitalize text-foreground">{member.role}</p>
          )}
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {PROJECT_ROLES.find((item) => item.id === role)?.hint}
          </p>
        </div>
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Close
        </Button>
        {canManage && dirty ? (
          <Button
            size="sm"
            className="flex-1"
            disabled={busy}
            onClick={() => void onSaveRole?.(role)}
          >
            {busy ? "Saving..." : "Save role"}
          </Button>
        ) : null}
        {canManage ? (
          <Button
            size="sm"
            variant="destructive"
            className="flex-1"
            disabled={busy}
            onClick={onUnassign}
          >
            Unassign
          </Button>
        ) : null}
      </SheetFooter>
    </SideSheet>
  );
}

export function SetupSheet({
  ingestUrl,
  apiKey,
  onClose,
}: {
  ingestUrl: string;
  apiKey?: string;
  onClose: () => void;
}) {
  return (
    <SideSheet label="Setup" onClose={onClose} wide>
      <SheetHeader
        eyebrow="Project"
        title="Setup"
        description="Paste a snippet into your app, or send the prompt to a coding agent."
        onClose={onClose}
      />
      <SheetBody>
        <SetupSnippet ingestUrl={ingestUrl} apiKey={apiKey} />
      </SheetBody>
    </SideSheet>
  );
}
