import type {
  ApiErrorBody,
  LogEntry,
  LogListResponse,
  Workspace,
  WorkspaceStats,
} from "./types";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = {
  method?: string;
  token?: string;
  apiKey?: string;
  body?: unknown;
  query?: Record<string, string | undefined>;
};

function buildUrl(path: string, query?: Record<string, string | undefined>): string {
  const url = new URL(path, `${API_URL}/`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value) {
        url.searchParams.set(key, value);
      }
    }
  }
  return url.toString();
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  } else if (options.apiKey) {
    headers.Authorization = `Bearer ${options.apiKey}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      0,
      "network_error",
      "Cannot reach the API. Make sure the NestJS server is running.",
    );
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const body = (data ?? {}) as ApiErrorBody;
    throw new ApiError(
      response.status,
      typeof body.error === "string" ? body.error : "request_failed",
      typeof body.message === "string" ? body.message : "Request failed.",
    );
  }

  return data as T;
}

export function createWorkspace(name: string) {
  return request<Workspace>("/workspaces", {
    method: "POST",
    body: { name },
  });
}

export function openWorkspace(workspaceId: string, apiKey: string) {
  return request<Workspace>("/workspaces/open", {
    method: "POST",
    body: { workspaceId, apiKey },
  });
}

export function getWorkspace(workspaceId: string, token: string) {
  return request<Workspace>(`/workspaces/${workspaceId}`, { token });
}

export function getWorkspaceStats(workspaceId: string, token: string) {
  return request<WorkspaceStats>(`/workspaces/${workspaceId}/stats`, { token });
}

export function rotateWorkspaceKey(workspaceId: string, token: string) {
  return request<Workspace>(`/workspaces/${workspaceId}/rotate-key`, {
    method: "POST",
    token,
  });
}

export function listLogs(
  workspaceId: string,
  token: string,
  query: Record<string, string | undefined>,
) {
  return request<LogListResponse>(`/workspaces/${workspaceId}/logs`, {
    token,
    query,
  });
}

export function getLog(workspaceId: string, token: string, logId: string) {
  return request<LogEntry>(`/workspaces/${workspaceId}/logs/${logId}`, { token });
}

export function sendTestLog(ingestUrl: string, apiKey: string) {
  return request<{ accepted: number }>(ingestUrl, {
    method: "POST",
    apiKey,
    body: {
      level: "info",
      message: "Test log from the Logtrail dashboard",
      service: "logtrail",
      metadata: { source: "dashboard" },
    },
  });
}
