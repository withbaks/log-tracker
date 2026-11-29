export const LOG_LEVELS = ["debug", "info", "warn", "error", "fatal"] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export type IngestStatus = "waiting" | "idle" | "live";

export type OrgRole = "owner" | "member";

export type ProjectRole = "admin" | "member";

export type ProjectAccess = {
  projectId: string;
  name: string;
  role: ProjectRole;
};

export type ProjectAssignment = {
  projectId: string;
  role?: ProjectRole;
};

export type OrgMember = {
  userId: string;
  email: string;
  name: string;
  role: OrgRole;
  projects?: ProjectAccess[];
};

export type OrgInvite = {
  id: string;
  email: string;
  role?: OrgRole;
  createdAt: string;
  projects?: ProjectAccess[];
};

export type ProjectMember = {
  userId: string;
  email: string;
  name: string;
  role: ProjectRole;
};

export type ReadKeyInfo = {
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
};

export type Project = {
  id: string;
  organizationId: string;
  name: string;
  ingestUrl: string;
  apiKeyPrefix: string;
  /** Read-only key for tools like CI. Only its prefix is ever returned after creation. */
  readKey?: ReadKeyInfo | null;
  lastLogAt: string | null;
  logCount: number;
  createdAt: string;
  apiKey?: string;
  /** Present once, right after a read key is created or replaced. */
  newReadKey?: string;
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

export type PulseSuggestion = {
  id: string;
  title: string;
  detail: string;
};

export type Gauge = {
  latest: number;
  max24h: number;
};

export type LatencyPulse = {
  p50: number;
  p95: number;
  samples: number;
};

export type WindowCount = {
  last5m: number;
  prev5m: number;
  last24h: number;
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
  latency?: LatencyPulse | null;
  cpu?: Gauge | null;
  rssMb?: Gauge | null;
  errorBurst?: WindowCount;
  authFails?: WindowCount;
  notFound?: WindowCount;
  checkFails?: WindowCount;
  suggestions?: PulseSuggestion[];
  checks?: {
    total: number;
    failing: number;
  };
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

export type AlertChannel = "discord" | "slack" | "whatsapp";

export type AlertKind =
  | "silent_ingest"
  | "error_burst"
  | "latency_p95"
  | "auth_spike"
  | "check_fail";

export type AlertDestination = {
  id: string;
  kind: AlertChannel;
  urlPrefix: string;
  createdAt: string;
};

export type AlertRule = {
  kind: AlertKind;
  enabled: boolean;
  threshold: number;
  lastFiredAt: string | null;
};

export type ProjectAlerts = {
  destinations: AlertDestination[];
  rules: AlertRule[];
};

export type ProbeCheck = {
  id: string;
  name: string;
  method: string;
  url: string;
  expectedStatus: number;
  expectHeader?: string;
  expectValue?: string;
  expectJsonPath?: string;
  expectJsonValue?: string;
  intervalSeconds: number;
  enabled: boolean;
  lastRunAt: string | null;
  lastOk: boolean | null;
  lastStatusCode: number | null;
  lastDurationMs: number | null;
  createdAt: string;
};

export type PressureRun = {
  id: string;
  checkId: string;
  checkName: string;
  concurrency: number;
  durationSeconds: number;
  status: string;
  requests: number;
  errors: number;
  p50: number | null;
  p95: number | null;
  rps: number | null;
  breakingAt: number | null;
  summary: string;
  createdAt: string;
  finishedAt: string | null;
};

export type DeployScanItem = {
  id: string;
  ok: boolean;
  title: string;
  detail: string;
};

export type DeployScan = {
  id: string;
  checkId: string;
  checkName: string;
  items: DeployScanItem[];
  createdAt: string;
};

export type ProjectChecks = {
  checks: ProbeCheck[];
  pressureRuns: PressureRun[];
  deployScans: DeployScan[];
};
