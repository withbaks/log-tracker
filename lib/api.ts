import type {
  ApiErrorBody,
  AuthUser,
  LogEntry,
  LogListResponse,
  Organization,
  OrganizationSummary,
  Project,
  ProjectAlerts,
  ProjectAssignment,
  ProjectChecks,
  ProjectStats,
  ProbeCheck,
  PressureRun,
  DeployScan,
} from "./types";

export const API_URL = (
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
    const code = typeof body.error === "string" ? body.error : "request_failed";
    const raw = typeof body.message === "string" ? body.message : "Request failed.";
    throw new ApiError(response.status, code, friendlyApiMessage(response.status, code, raw));
  }

  return data as T;
}

function friendlyApiMessage(status: number, code: string, message: string): string {
  if (status === 429 || code === "rate_limited" || /throttler|too many requests/i.test(message)) {
    return "Too many refreshes. Wait a moment and try again.";
  }
  return message;
}

export function registerAccount(name: string, email: string, password: string) {
  return request<AuthUser>("/auth/register", {
    method: "POST",
    body: { name, email, password },
  });
}

export function loginAccount(email: string, password: string) {
  return request<AuthUser>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function getMe(token: string) {
  return request<AuthUser>("/auth/me", { token });
}

export function createOrganization(token: string, name: string) {
  return request<Organization>("/organizations", {
    method: "POST",
    token,
    body: { name },
  });
}

export function listOrganizations(token: string) {
  return request<OrganizationSummary[]>("/organizations", { token });
}

export function joinOrganization(
  token: string,
  organizationId: string,
  accessKey: string,
) {
  return request<Organization>("/organizations/join", {
    method: "POST",
    token,
    body: { organizationId, accessKey },
  });
}

export function getOrganization(organizationId: string, token: string) {
  return request<Organization>(`/organizations/${organizationId}`, { token });
}

export function rotateOrganizationKey(organizationId: string, token: string) {
  return request<Organization>(`/organizations/${organizationId}/rotate-key`, {
    method: "POST",
    token,
  });
}

export function inviteOrganizationMember(
  organizationId: string,
  token: string,
  email: string,
  role: "owner" | "member" = "member",
  projects: ProjectAssignment[] = [],
) {
  return request<Organization>(`/organizations/${organizationId}/invites`, {
    method: "POST",
    token,
    body: { email, role, projects },
  });
}

export function updateOrganizationInvite(
  organizationId: string,
  token: string,
  inviteId: string,
  patch: { role?: "owner" | "member"; projects?: ProjectAssignment[] },
) {
  return request<Organization>(
    `/organizations/${organizationId}/invites/${inviteId}`,
    { method: "PATCH", token, body: patch },
  );
}

export function removeOrganizationInvite(
  organizationId: string,
  token: string,
  inviteId: string,
) {
  return request<Organization>(
    `/organizations/${organizationId}/invites/${inviteId}`,
    { method: "DELETE", token },
  );
}

export function updateOrganizationMember(
  organizationId: string,
  token: string,
  userId: string,
  role: "owner" | "member",
  projects?: ProjectAssignment[],
) {
  return request<Organization>(
    `/organizations/${organizationId}/members/${userId}`,
    { method: "PATCH", token, body: { role, projects } },
  );
}

export function removeOrganizationMember(
  organizationId: string,
  token: string,
  userId: string,
) {
  return request<Organization>(
    `/organizations/${organizationId}/members/${userId}`,
    { method: "DELETE", token },
  );
}

export function createProject(organizationId: string, token: string, name: string) {
  return request<Project>(`/organizations/${organizationId}/projects`, {
    method: "POST",
    token,
    body: { name },
  });
}

export function getProject(organizationId: string, projectId: string, token: string) {
  return request<Project>(
    `/organizations/${organizationId}/projects/${projectId}`,
    { token },
  );
}

export function getProjectStats(
  organizationId: string,
  projectId: string,
  token: string,
) {
  return request<ProjectStats>(
    `/organizations/${organizationId}/projects/${projectId}/stats`,
    { token },
  );
}

export function rotateProjectKey(
  organizationId: string,
  projectId: string,
  token: string,
) {
  return request<Project>(
    `/organizations/${organizationId}/projects/${projectId}/rotate-key`,
    {
      method: "POST",
      token,
    },
  );
}

export function createReadKey(
  organizationId: string,
  projectId: string,
  token: string,
) {
  return request<Project>(
    `/organizations/${organizationId}/projects/${projectId}/read-key`,
    { method: "POST", token },
  );
}

export function revokeReadKey(
  organizationId: string,
  projectId: string,
  token: string,
) {
  return request<Project>(
    `/organizations/${organizationId}/projects/${projectId}/read-key`,
    { method: "DELETE", token },
  );
}

export function assignProjectMember(
  organizationId: string,
  projectId: string,
  token: string,
  userId: string,
  role: "admin" | "member" = "member",
) {
  return request<Project>(
    `/organizations/${organizationId}/projects/${projectId}/members`,
    {
      method: "POST",
      token,
      body: { userId, role },
    },
  );
}

export function updateProjectMember(
  organizationId: string,
  projectId: string,
  token: string,
  userId: string,
  role: "admin" | "member",
) {
  return request<Project>(
    `/organizations/${organizationId}/projects/${projectId}/members/${userId}`,
    { method: "PATCH", token, body: { role } },
  );
}

export function removeProjectMember(
  organizationId: string,
  projectId: string,
  token: string,
  userId: string,
) {
  return request<Project>(
    `/organizations/${organizationId}/projects/${projectId}/members/${userId}`,
    { method: "DELETE", token },
  );
}

export function listLogs(
  organizationId: string,
  projectId: string,
  token: string,
  query: Record<string, string | undefined>,
) {
  return request<LogListResponse>(
    `/organizations/${organizationId}/projects/${projectId}/logs`,
    {
      token,
      query,
    },
  );
}

export function getLog(
  organizationId: string,
  projectId: string,
  token: string,
  logId: string,
) {
  return request<LogEntry>(
    `/organizations/${organizationId}/projects/${projectId}/logs/${logId}`,
    { token },
  );
}

export function getProjectAlerts(
  organizationId: string,
  projectId: string,
  token: string,
) {
  return request<ProjectAlerts>(
    `/organizations/${organizationId}/projects/${projectId}/alerts`,
    { token },
  );
}

export function createAlertDestination(
  organizationId: string,
  projectId: string,
  token: string,
  body: {
    kind: "discord" | "slack" | "whatsapp";
    url?: string;
    phoneNumberId?: string;
    accessToken?: string;
    recipient?: string;
  },
) {
  return request<ProjectAlerts["destinations"][number]>(
    `/organizations/${organizationId}/projects/${projectId}/alerts/destinations`,
    { method: "POST", token, body },
  );
}

export function getProjectChecks(
  organizationId: string,
  projectId: string,
  token: string,
) {
  return request<ProjectChecks>(
    `/organizations/${organizationId}/projects/${projectId}/checks`,
    { token },
  );
}

export function createProjectCheck(
  organizationId: string,
  projectId: string,
  token: string,
  body: {
    name: string;
    url: string;
    method?: string;
    expectedStatus?: number;
    intervalSeconds?: number;
    headers?: Record<string, string>;
    body?: string;
    expectHeader?: string;
    expectValue?: string;
    expectJsonPath?: string;
    expectJsonValue?: string;
  },
) {
  return request<ProbeCheck>(
    `/organizations/${organizationId}/projects/${projectId}/checks`,
    { method: "POST", token, body },
  );
}

export function updateProjectCheck(
  organizationId: string,
  projectId: string,
  token: string,
  checkId: string,
  patch: { enabled?: boolean; intervalSeconds?: number; expectedStatus?: number },
) {
  return request<ProbeCheck>(
    `/organizations/${organizationId}/projects/${projectId}/checks/${checkId}`,
    { method: "PATCH", token, body: patch },
  );
}

export function removeProjectCheck(
  organizationId: string,
  projectId: string,
  token: string,
  checkId: string,
) {
  return request<ProjectChecks>(
    `/organizations/${organizationId}/projects/${projectId}/checks/${checkId}`,
    { method: "DELETE", token },
  );
}

export function runProjectCheck(
  organizationId: string,
  projectId: string,
  token: string,
  checkId: string,
) {
  return request<ProbeCheck>(
    `/organizations/${organizationId}/projects/${projectId}/checks/${checkId}/run`,
    { method: "POST", token },
  );
}

export function startPressureRun(
  organizationId: string,
  projectId: string,
  token: string,
  checkId: string,
  concurrency: number,
  durationSeconds: number,
) {
  return request<PressureRun>(
    `/organizations/${organizationId}/projects/${projectId}/checks/${checkId}/pressure`,
    { method: "POST", token, body: { concurrency, durationSeconds } },
  );
}

export function runDeployScan(
  organizationId: string,
  projectId: string,
  token: string,
  checkId: string,
) {
  return request<DeployScan>(
    `/organizations/${organizationId}/projects/${projectId}/checks/${checkId}/scan`,
    { method: "POST", token },
  );
}

export function testAlertDestination(
  organizationId: string,
  projectId: string,
  token: string,
  destinationId: string,
) {
  return request<{ ok: true }>(
    `/organizations/${organizationId}/projects/${projectId}/alerts/destinations/${destinationId}/test`,
    { method: "POST", token },
  );
}

export function removeAlertDestination(
  organizationId: string,
  projectId: string,
  token: string,
  destinationId: string,
) {
  return request<ProjectAlerts>(
    `/organizations/${organizationId}/projects/${projectId}/alerts/destinations/${destinationId}`,
    { method: "DELETE", token },
  );
}

export function updateAlertRule(
  organizationId: string,
  projectId: string,
  token: string,
  kind: string,
  patch: { enabled?: boolean; threshold?: number },
) {
  return request<ProjectAlerts>(
    `/organizations/${organizationId}/projects/${projectId}/alerts/rules/${kind}`,
    { method: "PATCH", token, body: patch },
  );
}

export function sendTestLog(ingestUrl: string, apiKey: string) {
  return request<{ accepted: number }>(ingestUrl, {
    method: "POST",
    apiKey,
    body: {
      level: "info",
      message: "Test log from the ProdTruth dashboard",
      service: "prodtruth",
      metadata: { source: "dashboard" },
    },
  });
}
