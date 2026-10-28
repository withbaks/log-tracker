"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ErrorBanner } from "@/components/error-banner";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Field, SecretBlock, Section } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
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
} from "@/lib/api";
import { saveOrgSession } from "@/lib/session";

export default function TeamSettingsPage() {
  const session = useOrgSession();
  const organization = useOrganization();
  const setSession = useOrgSessionSetter();
  const refresh = useOrgRefresh();
  const [accessKey, setAccessKey] = useState(session.accessKey ?? "");
  const [inviteEmail, setInviteEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const isOwner = organization.role === "owner";
  const prefix = organization.accessKeyPrefix || session.accessKeyPrefix;

  async function rotate() {
    setRotating(true);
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
      setConfirmRotate(false);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not rotate the access key.",
      );
    } finally {
      setRotating(false);
    }
  }

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    setInviting(true);
    setError(null);
    try {
      await inviteOrganizationMember(
        session.organizationId,
        session.dashboardToken,
        inviteEmail.trim(),
      );
      setInviteEmail("");
      await refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not invite that person.",
      );
    } finally {
      setInviting(false);
    }
  }

  return (
    <div className="animate-rise">
      <PageHeader title="Team" description="Members, invites, and the join key for this team." />
      {error ? (
        <div className="mb-4">
          <ErrorBanner message={error} />
        </div>
      ) : null}

      <div className="glass-panel rounded-xl px-5 py-2">
        <Section title="Members">
          <ul className="divide-y divide-hairline overflow-hidden rounded-lg ring-1 ring-hairline">
            {organization.members.map((member) => (
              <li key={member.userId} className="flex items-center justify-between gap-3 px-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{member.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {member.role === "owner" ? "Owner" : "Member"}
                  </span>
                  {isOwner && member.role !== "owner" ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        void removeOrganizationMember(
                          session.organizationId,
                          session.dashboardToken,
                          member.userId,
                        )
                          .then(() => refresh())
                          .catch((caught) =>
                            setError(
                              caught instanceof ApiError
                                ? caught.message
                                : "Could not remove that member.",
                            ),
                          )
                      }
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          {isOwner ? (
            <form onSubmit={(event) => void invite(event)} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Input
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                type="email"
                required
                placeholder="teammate@company.com"
                className="min-w-0 flex-1"
              />
              <Button type="submit" disabled={inviting}>
                {inviting ? "Inviting..." : "Invite"}
              </Button>
            </form>
          ) : null}
          {isOwner && organization.invites.length > 0 ? (
            <ul className="mt-4 space-y-1">
              {organization.invites.map((invite) => (
                <li
                  key={invite.id}
                  className="flex items-center justify-between gap-3 rounded-md px-1 py-1.5 text-sm text-muted-foreground"
                >
                  <span className="truncate">{invite.email}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() =>
                      void removeOrganizationInvite(
                        session.organizationId,
                        session.dashboardToken,
                        invite.id,
                      )
                        .then(() => refresh())
                        .catch((caught) =>
                          setError(
                            caught instanceof ApiError
                              ? caught.message
                              : "Could not cancel that invite.",
                          ),
                        )
                    }
                  >
                    Cancel invite
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </Section>

        {isOwner ? (
          <Section
            title="Join key"
            description="Others join with this key and the same email they already use."
            action={accessKey ? <CopyButton value={accessKey} /> : null}
          >
            <SecretBlock
              value={accessKey || `${prefix}...`}
              masked={Boolean(accessKey) && !revealed}
            />
            <div className="mt-3 flex flex-col items-start gap-2">
              {!accessKey ? (
                <p className="text-sm text-muted-foreground">
                  Rotate the key to copy a new one in this browser.
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {accessKey ? (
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
            <div className="mt-6">
              <Field label="Team ID" value={session.organizationId} copy />
            </div>
          </Section>
        ) : null}
      </div>
    </div>
  );
}
