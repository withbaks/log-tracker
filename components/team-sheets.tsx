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
import type { OrgInvite, OrgMember, OrgRole } from "@/lib/types";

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

export function InviteSheet({
  teamName,
  busy,
  error,
  onClose,
  onInvite,
}: {
  teamName: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onInvite: (email: string, role: OrgRole) => Promise<boolean>;
}) {
  const inputId = useId();
  const roleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgRole>("member");

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, []);

  async function submit() {
    const value = email.trim();
    if (!value || busy) {
      return;
    }
    const ok = await onInvite(value, role);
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
  isSelf: boolean;
  isOwner: boolean;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onRemove: () => void;
  onSaveRole?: (role: OrgRole) => Promise<boolean>;
}) {
  const roleId = useId();
  const [role, setRole] = useState<OrgRole>(member.role);
  const canEditRole = Boolean(isOwner && onSaveRole);
  const canRemove = isOwner && !isSelf && member.role !== "owner";
  const dirty = role !== member.role;

  useEffect(() => {
    setRole(member.role);
  }, [member.role, member.userId]);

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
          {canEditRole ? (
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
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Close
        </Button>
        {canEditRole && dirty ? (
          <Button
            size="sm"
            className="flex-1"
            disabled={busy}
            onClick={() => void onSaveRole?.(role)}
          >
            {busy ? "Saving..." : "Save role"}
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
  busy,
  error,
  nestedOpen,
  onClose,
  onCancel,
}: {
  invite: OrgInvite;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onCancel: () => void;
}) {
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
          <p className="text-xs font-medium text-muted-foreground">Role</p>
          <p className="text-sm capitalize text-foreground">{invite.role ?? "member"}</p>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          They sign in with this email, then join with the team join key or accept from home.
        </p>
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Close
        </Button>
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
