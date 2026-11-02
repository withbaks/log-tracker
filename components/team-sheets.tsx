"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ErrorBanner } from "@/components/error-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SecretBlock } from "@/components/ui/field";
import {
  SheetBody,
  SheetFooter,
  SheetHeader,
  SideSheet,
} from "@/components/ui/side-sheet";
import { initials } from "@/lib/initials";
import { cn } from "cn";
import type { OrgInvite, OrgMember, OrgRole, ProjectRole } from "@/lib/types";

export type ProjectAccessDraft = { projectId: string; role: ProjectRole };
export type ProjectOption = { id: string; name: string };

const TEAM_ROLES: { id: OrgRole; label: string; hint: string }[] = [
  {
    id: "member",
    label: "Member",
    hint: "Can open assigned projects and read logs.",
  },
  {
    id: "owner",
    label: "Owner",
    hint: "Can invite people, rotate the join key, and manage projects.",
  },
];

const PROJECT_ROLES: { id: ProjectRole; label: string }[] = [
  { id: "member", label: "Member" },
  { id: "admin", label: "Admin" },
];

export function toAccessDraft(
  projects: { projectId: string; role?: string }[] | undefined,
): ProjectAccessDraft[] {
  return (projects ?? []).map((item) => ({
    projectId: item.projectId,
    role: item.role === "admin" ? "admin" : "member",
  }));
}

function accessSignature(items: ProjectAccessDraft[]) {
  return [...items]
    .sort((left, right) => left.projectId.localeCompare(right.projectId))
    .map((item) => `${item.projectId}:${item.role}`)
    .join("|");
}

function ProjectAccessPicker({
  projects,
  value,
  disabled,
  teamRole,
  onChange,
}: {
  projects: ProjectOption[];
  value: ProjectAccessDraft[];
  disabled?: boolean;
  teamRole: OrgRole;
  onChange: (next: ProjectAccessDraft[]) => void;
}) {
  const selected = new Map(value.map((item) => [item.projectId, item.role]));
  const allSelected = projects.length > 0 && projects.every((project) => selected.has(project.id));

  function toggle(projectId: string, checked: boolean) {
    if (checked) {
      onChange([...value.filter((item) => item.projectId !== projectId), { projectId, role: "member" }]);
      return;
    }
    onChange(value.filter((item) => item.projectId !== projectId));
  }

  function setRole(projectId: string, role: ProjectRole) {
    onChange(
      value.map((item) => (item.projectId === projectId ? { ...item, role } : item)),
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">Projects</p>
        {projects.length > 1 ? (
          <button
            type="button"
            disabled={disabled}
            className="font-mono text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-50"
            onClick={() =>
              onChange(
                allSelected
                  ? []
                  : projects.map((project) => ({
                      projectId: project.id,
                      role: selected.get(project.id) ?? "member",
                    })),
              )
            }
          >
            {allSelected ? "Clear" : "Select all"}
          </button>
        ) : null}
      </div>
      {projects.length === 0 ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          This team has no projects yet. They can still join, then get assigned later.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-hairline">
          {projects.map((project) => {
            const role = selected.get(project.id);
            const checked = role !== undefined;
            return (
              <li
                key={project.id}
                className="flex items-center gap-3 border-b border-hairline px-3 py-2.5 last:border-b-0"
              >
                <label className="flex min-w-0 flex-1 items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={(event) => toggle(project.id, event.target.checked)}
                    className="size-4 rounded border-hairline-strong"
                  />
                  <span className="truncate text-sm text-foreground">{project.name}</span>
                </label>
                {checked ? (
                  <select
                    value={role}
                    disabled={disabled}
                    aria-label={`${project.name} project role`}
                    onChange={(event) => setRole(project.id, event.target.value as ProjectRole)}
                    className={cn(
                      "h-8 shrink-0 rounded-md border border-hairline-strong bg-card px-2 text-xs text-foreground outline-none",
                      "focus-visible:ring-[3px] focus-visible:ring-ring/40",
                    )}
                  >
                    {PROJECT_ROLES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {teamRole === "owner"
          ? "Owners can open every project. Assignments still apply if their team role changes."
          : "They only see the projects you pick. Leave this empty if they should join the team first."}
      </p>
    </div>
  );
}

export function InviteSheet({
  teamName,
  projects,
  busy,
  error,
  onClose,
  onInvite,
}: {
  teamName: string;
  projects: ProjectOption[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onInvite: (email: string, role: OrgRole, projects: ProjectAccessDraft[]) => Promise<boolean>;
}) {
  const inputId = useId();
  const roleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgRole>("member");
  const [access, setAccess] = useState<ProjectAccessDraft[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, []);

  async function submit() {
    const value = email.trim();
    if (!value || busy) {
      return;
    }
    const ok = await onInvite(value, role, access);
    if (ok) {
      onClose();
    }
  }

  return (
    <SideSheet label="Invite member" onClose={onClose}>
      <SheetHeader
        eyebrow="People"
        title="Invite member"
        description={`They join ${teamName} with this email.`}
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="space-y-1.5">
          <label htmlFor={inputId} className="text-xs font-medium text-muted-foreground">
            Email
          </label>
          <Input
            ref={inputRef}
            id={inputId}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="teammate@company.com"
            disabled={busy}
            className="h-10 font-mono"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void submit();
              }
            }}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={roleId} className="text-xs font-medium text-muted-foreground">
            Role
          </label>
          <select
            id={roleId}
            value={role}
            onChange={(event) => setRole(event.target.value as OrgRole)}
            disabled={busy}
            className="h-10 w-full rounded-md border border-hairline-strong bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {TEAM_ROLES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {TEAM_ROLES.find((item) => item.id === role)?.hint}
          </p>
        </div>
        <ProjectAccessPicker
          projects={projects}
          value={access}
          disabled={busy}
          teamRole={role}
          onChange={setAccess}
        />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Use the same email they already sign in with. They can also join with the team join key as a member.
        </p>
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="sm"
          className="flex-1"
          disabled={busy || !email.trim()}
          onClick={() => void submit()}
        >
          {busy ? "Sending..." : "Send invite"}
        </Button>
      </SheetFooter>
    </SideSheet>
  );
}

export function MemberSheet({
  member,
  projects,
  isSelf,
  isOwner,
  busy,
  error,
  nestedOpen,
  onClose,
  onRemove,
  onSaveRole,
}: {
  member: OrgMember;
  projects: ProjectOption[];
  isSelf: boolean;
  isOwner: boolean;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onRemove: () => void;
  onSaveRole?: (role: OrgRole, projects: ProjectAccessDraft[]) => Promise<boolean>;
}) {
  const roleId = useId();
  const [role, setRole] = useState<OrgRole>(member.role);
  const [access, setAccess] = useState<ProjectAccessDraft[]>(() => toAccessDraft(member.projects));
  const canEdit = Boolean(isOwner && onSaveRole);
  const canRemove = isOwner && !isSelf && member.role !== "owner";
  const dirty =
    role !== member.role || accessSignature(access) !== accessSignature(toAccessDraft(member.projects));

  useEffect(() => {
    setRole(member.role);
    setAccess(toAccessDraft(member.projects));
  }, [member]);

  return (
    <SideSheet label={member.name} onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Member"
        title={member.name}
        description={member.email}
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="flex items-center gap-3 rounded-xl border border-hairline bg-well/40 px-3 py-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card font-mono text-xs font-semibold text-foreground ring-1 ring-hairline">
            {initials(member.name, member.email)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {member.name}
              {isSelf ? (
                <span className="ml-1.5 font-mono text-[10px] font-normal text-muted-foreground">
                  you
                </span>
              ) : null}
            </p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">{member.email}</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor={roleId} className="text-xs font-medium text-muted-foreground">
            Role
          </label>
          {canEdit ? (
            <select
              id={roleId}
              value={role}
              onChange={(event) => setRole(event.target.value as OrgRole)}
              disabled={busy}
              className="h-10 w-full rounded-md border border-hairline-strong bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
            >
              {TEAM_ROLES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm capitalize text-foreground">{member.role}</p>
          )}
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {TEAM_ROLES.find((item) => item.id === role)?.hint}
          </p>
        </div>
        {canEdit ? (
          <ProjectAccessPicker
            projects={projects}
            value={access}
            disabled={busy}
            teamRole={role}
            onChange={setAccess}
          />
        ) : (
          <AssignedProjectsList
            projects={member.projects ?? []}
            teamRole={member.role}
          />
        )}
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Close
        </Button>
        {canEdit && dirty ? (
          <Button
            size="sm"
            className="flex-1"
            disabled={busy}
            onClick={() => void onSaveRole?.(role, access)}
          >
            {busy ? "Saving..." : "Save"}
          </Button>
        ) : null}
        {canRemove ? (
          <Button
            size="sm"
            variant="destructive"
            className="flex-1"
            disabled={busy}
            onClick={onRemove}
          >
            Remove
          </Button>
        ) : null}
      </SheetFooter>
    </SideSheet>
  );
}

export function PendingInviteSheet({
  invite,
  projects,
  busy,
  error,
  nestedOpen,
  onClose,
  onCancel,
  onSave,
}: {
  invite: OrgInvite;
  projects: ProjectOption[];
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onCancel: () => void;
  onSave: (role: OrgRole, projects: ProjectAccessDraft[]) => Promise<boolean>;
}) {
  const roleId = useId();
  const currentRole: OrgRole = invite.role === "owner" ? "owner" : "member";
  const [role, setRole] = useState<OrgRole>(currentRole);
  const [access, setAccess] = useState<ProjectAccessDraft[]>(() => toAccessDraft(invite.projects));
  const dirty =
    role !== currentRole || accessSignature(access) !== accessSignature(toAccessDraft(invite.projects));

  useEffect(() => {
    setRole(currentRole);
    setAccess(toAccessDraft(invite.projects));
  }, [currentRole, invite]);

  return (
    <SideSheet label={`Invite ${invite.email}`} onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Waiting"
        title={invite.email}
        description="This person has not joined yet."
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="space-y-1.5">
          <label htmlFor={roleId} className="text-xs font-medium text-muted-foreground">
            Role
          </label>
          <select
            id={roleId}
            value={role}
            onChange={(event) => setRole(event.target.value as OrgRole)}
            disabled={busy}
            className="h-10 w-full rounded-md border border-hairline-strong bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {TEAM_ROLES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {TEAM_ROLES.find((item) => item.id === role)?.hint}
          </p>
        </div>
        <ProjectAccessPicker
          projects={projects}
          value={access}
          disabled={busy}
          teamRole={role}
          onChange={setAccess}
        />
        <p className="text-sm leading-6 text-muted-foreground">
          They sign in with this email, then join with the team join key or accept from home.
        </p>
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Close
        </Button>
        {dirty ? (
          <Button
            size="sm"
            className="flex-1"
            disabled={busy}
            onClick={() => void onSave(role, access)}
          >
            {busy ? "Saving..." : "Save"}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="destructive"
          className="flex-1"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel invite
        </Button>
      </SheetFooter>
    </SideSheet>
  );
}

function AssignedProjectsList({
  projects,
  teamRole,
}: {
  projects: { projectId: string; name: string; role: string }[];
  teamRole: OrgRole;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">Projects</p>
      {teamRole === "owner" ? (
        <p className="text-sm text-foreground">All projects</p>
      ) : projects.length === 0 ? (
        <p className="text-sm text-muted-foreground">No projects assigned</p>
      ) : (
        <ul className="overflow-hidden rounded-xl border border-hairline">
          {projects.map((project) => (
            <li
              key={project.projectId}
              className="flex items-center justify-between gap-3 border-b border-hairline px-3 py-2.5 last:border-b-0"
            >
              <span className="truncate text-sm text-foreground">{project.name}</span>
              <span className="shrink-0 font-mono text-[11px] capitalize text-muted-foreground">
                {project.role}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function JoinKeySheet({
  accessKey,
  prefix,
  revealed,
  busy,
  error,
  nestedOpen,
  onClose,
  onReveal,
  onRotate,
}: {
  accessKey: string;
  prefix: string;
  revealed: boolean;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onReveal: () => void;
  onRotate: () => void;
}) {
  return (
    <SideSheet label="Join key" onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Access"
        title="Join key"
        description="Others join with this key and the same email they already use."
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Key
            </p>
            {accessKey ? <CopyButton value={accessKey} /> : null}
          </div>
          <SecretBlock
            value={accessKey || `${prefix}...`}
            masked={Boolean(accessKey) && !revealed}
          />
        </div>
        {!accessKey ? (
          <p className="text-sm leading-6 text-muted-foreground">
            This browser does not have the full key. Rotate to copy a new one here.
          </p>
        ) : null}
      </SheetBody>
      <SheetFooter>
        {accessKey ? (
          <Button size="sm" variant="outline" className="flex-1" onClick={onReveal}>
            {revealed ? "Hide" : "Reveal"}
          </Button>
        ) : null}
        <Button size="sm" variant="destructive" className="flex-1" disabled={busy} onClick={onRotate}>
          Rotate key
        </Button>
      </SheetFooter>
    </SideSheet>
  );
}

export function ConfirmSheet({
  eyebrow,
  title,
  description,
  confirmLabel,
  busy,
  error,
  onBack,
  onConfirm,
}: {
  eyebrow: string;
  title: string;
  description: string;
  confirmLabel: string;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onConfirm: () => void;
}) {
  return (
    <SideSheet label={title} onClose={onBack} layer="nested">
      <SheetHeader eyebrow={eyebrow} title={title} onClose={onBack} back />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onBack}>
          Back
        </Button>
        <Button
          size="sm"
          variant="destructive"
          className="flex-1"
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? "Working..." : confirmLabel}
        </Button>
      </SheetFooter>
    </SideSheet>
  );
}
