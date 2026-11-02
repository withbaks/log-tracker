import type { AlertChannel, AlertKind, AlertRule } from "./types";

export const ALERT_CHANNELS: { id: AlertChannel; label: string; hint: string }[] = [
  {
    id: "discord",
    label: "Discord",
    hint: "Incoming webhook from a Discord channel.",
  },
  {
    id: "slack",
    label: "Slack",
    hint: "Incoming webhook from a Slack channel.",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    hint: "Cloud API. Free-form text only works inside a 24-hour session. Meta may require an approved template.",
  },
];

export function channelLabel(kind: AlertChannel): string {
  return ALERT_CHANNELS.find((item) => item.id === kind)?.label ?? kind;
}

export const ALERT_RULES: {
  kind: AlertKind;
  label: string;
  hint: string;
  unit: string;
}[] = [
  {
    kind: "silent_ingest",
    label: "Ingest went quiet",
    hint: "Ping when no logs arrive for this many minutes.",
    unit: "min",
  },
  {
    kind: "error_burst",
    label: "Error burst",
    hint: "Ping when this many errors land in 5 minutes.",
    unit: "errors",
  },
  {
    kind: "latency_p95",
    label: "Slow p95",
    hint: "Ping when p95 latency crosses this many milliseconds.",
    unit: "ms",
  },
  {
    kind: "auth_spike",
    label: "Auth failures",
    hint: "Ping when this many 401/403 or auth.fail events land in 5 minutes.",
    unit: "events",
  },
  {
    kind: "check_fail",
    label: "Check failed",
    hint: "Ping when this many saved-check runs fail in 5 minutes.",
    unit: "fails",
  },
];

export function ruleCopy(rule: AlertRule) {
  return ALERT_RULES.find((item) => item.kind === rule.kind) ?? ALERT_RULES[1];
}

export function formatMs(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 10_000 ? 0 : 1)}s`;
  }
  return `${Math.round(value)}ms`;
}
