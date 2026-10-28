import type { AuthUser, Organization, Project } from "./types";

const USER_KEY = "logtrail.user";
const STORAGE_KEY = "logtrail.orgs";

export type StoredUser = {
  userId: string;
  email: string;
  name: string;
  token: string;
  lastOrganizationId?: string;
};

export type StoredProject = {
  projectId: string;
  name: string;
  ingestUrl: string;
  apiKeyPrefix: string;
  apiKey?: string;
};

export type StoredOrgSession = {
  organizationId: string;
  name: string;
  dashboardToken: string;
  accessKeyPrefix: string;
  accessKey?: string;
  lastProjectId?: string;
  projects: Record<string, StoredProject>;
};

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

export function getUserSession(): StoredUser | null {
  if (!canUseStorage()) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const value = parsed as Partial<StoredUser>;
    if (!value.userId || !value.email || !value.token) {
      return null;
    }
    return {
      userId: value.userId,
      email: value.email,
      name: value.name ?? value.email,
      token: value.token,
      lastOrganizationId: value.lastOrganizationId,
    };
  } catch {
    return null;
  }
}

export function saveUserSession(user: StoredUser): void {
  if (!canUseStorage()) {
    return;
  }
  const previous = getUserSession();
  window.localStorage.setItem(
    USER_KEY,
    JSON.stringify({
      ...previous,
      ...user,
      lastOrganizationId: user.lastOrganizationId ?? previous?.lastOrganizationId,
    }),
  );
}

export function clearUserSession(): void {
  if (!canUseStorage()) {
    return;
  }
  window.localStorage.removeItem(USER_KEY);
}

export function userFromAuth(payload: AuthUser): StoredUser {
  if (!payload.token) {
    throw new Error("Session was not returned.");
  }
  return {
    userId: payload.id,
    email: payload.email,
    name: payload.name,
    token: payload.token,
  };
}

function readAll(): Record<string, StoredOrgSession> {
  if (!canUseStorage()) {
    return {};
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return {};
    }
    return parsed as Record<string, StoredOrgSession>;
  } catch {
    return {};
  }
}

function writeAll(sessions: Record<string, StoredOrgSession>): void {
  if (!canUseStorage()) {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

export function getOrgSession(organizationId: string): StoredOrgSession | null {
  return readAll()[organizationId] ?? null;
}

export function saveOrgSession(session: StoredOrgSession): void {
  const sessions = readAll();
  const previous = sessions[session.organizationId];
  sessions[session.organizationId] = {
    ...previous,
    ...session,
    accessKey: session.accessKey ?? previous?.accessKey,
    lastProjectId: session.lastProjectId ?? previous?.lastProjectId,
    projects: {
      ...previous?.projects,
      ...session.projects,
    },
  };
  writeAll(sessions);
}

export function saveProjectSecrets(
  organizationId: string,
  project: StoredProject,
): void {
  const current = getOrgSession(organizationId);
  const base =
    current ??
    ({
      organizationId,
      name: "",
      dashboardToken: "",
      accessKeyPrefix: "",
      projects: {},
    } satisfies StoredOrgSession);
  const previous = base.projects[project.projectId];
  saveOrgSession({
    ...base,
    projects: {
      ...base.projects,
      [project.projectId]: {
        ...previous,
        ...project,
        apiKey: project.apiKey ?? previous?.apiKey,
      },
    },
  });
}

export function orgFromCreate(
  payload: Organization,
  token: string,
): StoredOrgSession {
  const projects: Record<string, StoredProject> = {};
  for (const project of payload.projects) {
    projects[project.id] = projectFromPayload(project);
  }
  return {
    organizationId: payload.id,
    name: payload.name,
    dashboardToken: token,
    accessKeyPrefix: payload.accessKeyPrefix,
    accessKey: payload.accessKey,
    projects,
  };
}

export function projectFromPayload(project: Project): StoredProject {
  return {
    projectId: project.id,
    name: project.name,
    ingestUrl: project.ingestUrl,
    apiKeyPrefix: project.apiKeyPrefix,
    apiKey: project.apiKey,
  };
}

export function mergeOrgFromServer(
  session: StoredOrgSession,
  organization: Organization,
  token: string,
): StoredOrgSession {
  const projects: Record<string, StoredProject> = {};
  for (const project of organization.projects) {
    const previous = session.projects[project.id];
    projects[project.id] = {
      projectId: project.id,
      name: project.name,
      ingestUrl: project.ingestUrl,
      apiKeyPrefix: project.apiKeyPrefix,
      apiKey: previous?.apiKey,
    };
  }
  return {
    ...session,
    name: organization.name,
    dashboardToken: token,
    accessKeyPrefix: organization.accessKeyPrefix,
    projects,
  };
}

export function emptyOrgSession(
  organization: Organization,
  token: string,
): StoredOrgSession {
  return mergeOrgFromServer(
    {
      organizationId: organization.id,
      name: organization.name,
      dashboardToken: token,
      accessKeyPrefix: organization.accessKeyPrefix,
      projects: {},
    },
    organization,
    token,
  );
}
