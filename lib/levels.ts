import type { LogLevel } from "./types";

const LEVEL_STYLES: Record<string, string> = {
  debug: "bg-secondary text-muted-foreground",
  info: "bg-status-good text-status-good-fg",
  warn: "bg-status-warn text-status-warn-fg",
  error: "bg-status-critical text-status-critical-fg",
  fatal: "bg-status-serious text-status-serious-fg",
};

export function levelClassName(level: string): string {
  return LEVEL_STYLES[level] ?? LEVEL_STYLES.info;
}

export function isLogLevel(value: string): value is LogLevel {
  return value in LEVEL_STYLES;
}
