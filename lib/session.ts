import type { Workspace } from "./types";

const STORAGE_KEY = "logtrail.sessions";

export type StoredSession = {
  workspaceId: string;
  name: string;
  dashboardToken: string;
  ingestUrl: string;
  apiKeyPrefix: string;
  apiKey?: string;
};

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

function readAll(): Record<string, StoredSession> {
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
    return parsed as Record<string, StoredSession>;
  } catch {
    return {};
  }
}

function writeAll(sessions: Record<string, StoredSession>): void {
  if (!canUseStorage()) {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

export function getSession(workspaceId: string): StoredSession | null {
  return readAll()[workspaceId] ?? null;
}

export function saveSession(session: StoredSession): void {
  const sessions = readAll();
  const previous = sessions[session.workspaceId];
  sessions[session.workspaceId] = {
    ...previous,
    ...session,
    apiKey: session.apiKey ?? previous?.apiKey,
  };
  writeAll(sessions);
}

export function updateSessionApiKey(
  workspaceId: string,
  apiKey: string,
  apiKeyPrefix: string,
): void {
  const current = getSession(workspaceId);
  if (!current) {
    return;
  }
  saveSession({ ...current, apiKey, apiKeyPrefix });
}

export function clearSessionApiKey(workspaceId: string): void {
  const sessions = readAll();
  const current = sessions[workspaceId];
  if (!current) {
    return;
  }
  delete current.apiKey;
  sessions[workspaceId] = current;
  writeAll(sessions);
}

export function workspaceFromCreate(payload: Workspace): StoredSession {
  if (!payload.dashboardToken) {
    throw new Error("Dashboard session was not returned.");
  }
  return {
    workspaceId: payload.id,
    name: payload.name,
    dashboardToken: payload.dashboardToken,
    ingestUrl: payload.ingestUrl,
    apiKeyPrefix: payload.apiKeyPrefix,
    apiKey: payload.apiKey,
  };
}
