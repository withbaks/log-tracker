"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, getOrganization, joinOrganization, listOrganizations } from "@/lib/api";
import {
  clearUserSession,
  emptyOrgSession,
  getOrgSession,
  getUserSession,
  mergeOrgFromServer,
  orgFromCreate,
  saveOrgSession,
  saveUserSession,
  type StoredOrgSession,
  type StoredProject,
  type StoredUser,
} from "@/lib/session";
import type { Organization, OrganizationSummary } from "@/lib/types";

type OrgContextValue = {
  user: StoredUser;
  session: StoredOrgSession;
  organization: Organization;
  organizations: OrganizationSummary[];
  setSession: (session: StoredOrgSession) => void;
  refresh: () => Promise<void>;
};

const OrgContext = createContext<OrgContextValue | null>(null);

export function useOrgSession(): StoredOrgSession {
  return useOrgContext().session;
}

export function useOrganization(): Organization {
  return useOrgContext().organization;
}

export function useOrgSessionSetter() {
  return useOrgContext().setSession;
}

export function useOrgRefresh() {
  return useOrgContext().refresh;
}

export function useCurrentUser(): StoredUser {
  return useOrgContext().user;
}

export function useCurrentProject(): StoredProject | null {
  const { session, organization } = useOrgContext();
  const params = useParams<{ projectId?: string }>();
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const stored = projectId ? session.projects[projectId] : undefined;
  const summary = projectId
    ? organization.projects.find((project) => project.id === projectId)
    : undefined;

  return useMemo(() => {
    if (!projectId) {
      return null;
    }
    if (!stored && !summary) {
      return null;
    }
    return {
      projectId,
      name: stored?.name ?? summary?.name ?? "Project",
      ingestUrl: stored?.ingestUrl ?? summary?.ingestUrl ?? "",
      apiKeyPrefix: stored?.apiKeyPrefix ?? summary?.apiKeyPrefix ?? "",
      apiKey: stored?.apiKey,
    };
  }, [projectId, stored, summary]);
}

function useOrgContext(): OrgContextValue {
  const value = useContext(OrgContext);
  if (!value) {
    throw new Error("Team session is not available.");
  }
  return value;
}

export function OrgShell({
  organizationId,
  children,
}: {
  organizationId: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const params = useParams<{ projectId?: string }>();
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const [user, setUser] = useState<StoredUser | null>(null);
  const [session, setSession] = useState<StoredOrgSession | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [ready, setReady] = useState(false);
  const [needsJoin, setNeedsJoin] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadForUser = useCallback(
    async (nextUser: StoredUser) => {
      const [nextOrg, nextOrgs] = await Promise.all([
        getOrganization(organizationId, nextUser.token),
        listOrganizations(nextUser.token).catch(() => [] as OrganizationSummary[]),
      ]);
      const stored = getOrgSession(organizationId);
      const merged = mergeOrgFromServer(
        stored ?? emptyOrgSession(nextOrg, nextUser.token),
        nextOrg,
        nextUser.token,
      );
      saveOrgSession(merged);
      saveUserSession({ ...nextUser, lastOrganizationId: organizationId });
      setUser(nextUser);
      setSession(merged);
      setOrganization(nextOrg);
      setOrganizations(nextOrgs);
      setNeedsJoin(false);
      setLoadError(null);
    },
    [organizationId],
  );

  useEffect(() => {
    const storedUser = getUserSession();
    setUser(storedUser);
    setReady(true);
    if (!storedUser) {
      return;
    }
    void loadForUser(storedUser).catch((caught) => {
      if (caught instanceof ApiError && caught.status === 401) {
        clearUserSession();
        setUser(null);
        return;
      }
      if (caught instanceof ApiError && caught.status === 403) {
        setNeedsJoin(true);
        setLoadError(null);
        return;
      }
      setLoadError(
        caught instanceof ApiError ? caught.message : "Could not load this team.",
      );
    });
  }, [loadForUser]);

  useEffect(() => {
    if (!projectId) {
      return;
    }
    setSession((current) => {
      if (!current || current.lastProjectId === projectId) {
        return current;
      }
      const next = { ...current, lastProjectId: projectId };
      saveOrgSession(next);
      return next;
    });
  }, [projectId]);

  const value = useMemo(
    () =>
      user && session && organization
        ? {
            user,
            session,
            organization,
            organizations,
            setSession: (next: StoredOrgSession) => {
              saveOrgSession(next);
              setSession(next);
            },
            refresh: async () => {
              await loadForUser(user);
            },
          }
        : null,
    [loadForUser, organization, organizations, session, user],
  );

  if (!ready) {
    return <SessionSplash message="Checking session..." />;
  }

  if (!user) {
    return (
      <GatePanel
        title="Sign in to open this team"
        description="Use the same email across every team you belong to, then switch from the header."
      >
        <Button className="w-full" asChild>
          <Link href="/">Go to sign in</Link>
        </Button>
      </GatePanel>
    );
  }

  if (needsJoin) {
    return (
      <JoinForm
        organizationId={organizationId}
        token={user.token}
        onJoin={async (nextOrg) => {
          const nextSession = orgFromCreate(nextOrg, user.token);
          saveOrgSession(nextSession);
          await loadForUser(user);
        }}
      />
    );
  }

  if (!organization || !session || !value) {
    return (
      <GatePanel
        title={loadError ? "Could not load this team" : "Loading team..."}
        description={loadError ?? "Fetching projects and membership."}
      />
    );
  }

  const projects = organization.projects;
  const activeProjectId =
    projectId ??
    (session.lastProjectId && projects.some((project) => project.id === session.lastProjectId)
      ? session.lastProjectId
      : projects[0]?.id);

  function signOut() {
    clearUserSession();
    router.push("/");
  }

  return (
    <OrgContext.Provider value={value}>
      <AppShell
        email={user.email}
        orgId={organizationId}
        teamName={organization.name}
        teams={organizations.map((org) => ({ id: org.id, name: org.name }))}
        projectId={activeProjectId}
        projects={projects.map((project) => ({ id: project.id, name: project.name }))}
        ingestLabel={projects.length > 0 ? "Ready to ingest" : "No projects yet"}
        ingestOk={projects.length > 0}
        onSwitchTeam={(id) => router.push(`/o/${id}`)}
        onSwitchProject={(id) => router.push(`/o/${organizationId}/p/${id}`)}
        onSignOut={signOut}
      >
        {children}
      </AppShell>
    </OrgContext.Provider>
  );
}

function SessionSplash({ message }: { message: string }) {
  return (
    <div
      className="flex h-dvh items-center justify-center bg-canvas px-4 text-foreground"
      suppressHydrationWarning
    >
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function GatePanel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="atmosphere-workspace relative flex h-dvh items-center justify-center overflow-hidden px-4 text-foreground">
      <div className="glass-panel animate-sheet relative z-10 w-full max-w-md rounded-2xl p-5 sm:p-8">
        <p className="text-xs text-muted-foreground">ProdTruth</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        {children ? <div className="mt-5">{children}</div> : null}
      </div>
    </div>
  );
}

function JoinForm({
  organizationId,
  token,
  onJoin,
}: {
  organizationId: string;
  token: string;
  onJoin: (organization: Organization) => Promise<void>;
}) {
  const [accessKey, setAccessKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const organization = await joinOrganization(
        token,
        organizationId,
        accessKey.trim(),
      );
      await onJoin(organization);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not join this team.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <GatePanel
      title="Join this team"
      description="You are signed in, but you are not a member yet. Enter the team access key."
    >
      <form onSubmit={(event) => void onSubmit(event)} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="join-key" className="text-xs font-medium text-muted-foreground">
            Access key
          </label>
          <Input
            id="join-key"
            value={accessKey}
            onChange={(event) => setAccessKey(event.target.value)}
            type="password"
            autoComplete="off"
            required
            className="font-mono"
          />
        </div>
        {error ? (
          <p
            className="rounded-md border border-destructive/30 bg-status-critical px-3 py-2 text-sm text-status-critical-fg"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? "Joining..." : "Join team"}
        </Button>
      </form>
    </GatePanel>
  );
}
