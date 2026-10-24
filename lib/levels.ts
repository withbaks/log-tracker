import type { LogLevel } from "./types";

const LEVEL_STYLES: Record<string, string> = {
  debug: "text-stone-400 bg-stone-400/10 ring-stone-400/20",
  info: "text-sky-300 bg-sky-300/10 ring-sky-300/20",
  warn: "text-amber-300 bg-amber-300/10 ring-amber-300/20",
  error: "text-rose-300 bg-rose-300/10 ring-rose-300/20",
  fatal: "text-fuchsia-300 bg-fuchsia-300/10 ring-fuchsia-300/20",
};

export function levelClassName(level: string): string {
  return LEVEL_STYLES[level] ?? LEVEL_STYLES.info;
}

export function isLogLevel(value: string): value is LogLevel {
  return value in LEVEL_STYLES;
}
