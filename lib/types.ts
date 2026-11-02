export const LOG_LEVELS = ["debug", "info", "warn", "error", "fatal"] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export type IngestStatus = "waiting" | "idle" | "live";

export type OrgRole = "owner" | "member";

export type ProjectRole = "admin" | "member";

export type OrgMember = {
  userId: string;
  email: string;
  name: string;
  role: OrgRole;
};

export type OrgInvite = {
  id: string;
  email: string;
  role?: OrgRole;
  createdAt: string;
};

export type ProjectMember = {
  userId: string;
  email: string;
  name: string;
  role: ProjectRole;
};

export type Project = {
  id: string;
  organizationId: string;
  name: string;
  ingestUrl: string;
  apiKeyPrefix: string;
  lastLogAt: string | null;
  logCount: number;
  createdAt: string;
  apiKey?: string;
  members?: ProjectMember[];
};

export type Organization = {
  id: string;
  name: string;
  accessKeyPrefix: string;
  createdAt: string;
  role: OrgRole;
  projects: Project[];
  members: OrgMember[];
  invites: OrgInvite[];
  accessKey?: string;
};

export type OrganizationSummary = {
  id: string;
  name: string;
  role: OrgRole;
  createdAt: string;
};

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  token?: string;
  organizations?: OrganizationSummary[];
};

export type LevelCounts = {
  debug: number;
  info: number;
  warn: number;
  error: number;
  fatal: number;
};

export type HourBucket = {
  at: string;
  count: number;
  errors: number;
};

export type ProjectStats = {
  logCount: number;
  lastLogAt: string | null;
  lastReceivedAt: string | null;
  status: IngestStatus;
  services: string[];
  levels?: LevelCounts;
  last24h?: number;
  last24hErrors?: number;
  hours?: HourBucket[];
};

export type LogEntry = {
  id: string;
  timestamp: string;
  receivedAt: string;
  level: LogLevel | string;
  message: string;
  service: string;
  metadata: Record<string, unknown>;
};

export type LogListResponse = {
  items: LogEntry[];
  nextCursor: string | null;
};

export type ApiErrorBody = {
  error?: string;
  message?: string;
  details?: { field: string; message: string }[];
};

export type TimeRange = "15m" | "1h" | "24h" | "7d" | "all";

export type LogFilters = {
  q: string;
  level: string;
  service: string;
  range: TimeRange;
};
