export const LOG_LEVELS = ["debug", "info", "warn", "error", "fatal"] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export type IngestStatus = "waiting" | "idle" | "live";

export type Workspace = {
  id: string;
  name: string;
  ingestUrl: string;
  apiKeyPrefix: string;
  lastLogAt: string | null;
  logCount: number;
  createdAt: string;
  apiKey?: string;
  dashboardToken?: string;
};

export type WorkspaceStats = {
  logCount: number;
  lastLogAt: string | null;
  lastReceivedAt: string | null;
  status: IngestStatus;
  services: string[];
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
