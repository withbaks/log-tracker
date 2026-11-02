"use client";

import { useId, useState } from "react";
import { ErrorBanner } from "@/components/error-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SheetBody,
  SheetFooter,
  SheetHeader,
  SideSheet,
} from "@/components/ui/side-sheet";
import { formatMs } from "@/lib/alerts";
import { formatRelative } from "@/lib/time";
import type { ProbeCheck } from "@/lib/types";

const METHODS = ["GET", "HEAD", "OPTIONS", "POST", "PUT", "PATCH", "DELETE"] as const;
const BODY_METHODS = new Set<(typeof METHODS)[number]>(["POST", "PUT", "PATCH"]);
const INTERVALS = [
  { value: 60, label: "Every minute" },
  { value: 300, label: "Every 5 minutes" },
  { value: 900, label: "Every 15 minutes" },
  { value: 3600, label: "Every hour" },
] as const;
const CONCURRENCY = [1, 5, 20] as const;
const DURATIONS = [15, 30, 60] as const;

export function AddCheckSheet({
  busy,
  error,
  onClose,
  onSave,
}: {
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (input: {
    name: string;
    url: string;
    method: string;
    expectedStatus: number;
    intervalSeconds: number;
    headers?: Record<string, string>;
    body?: string;
    expectHeader?: string;
    expectValue?: string;
    expectJsonPath?: string;
    expectJsonValue?: string;
  }) => Promise<boolean>;
}) {
  const nameId = useId();
  const urlId = useId();
  const methodId = useId();
  const statusId = useId();
  const intervalId = useId();
  const headerNameId = useId();
  const headerValueId = useId();
  const bodyId = useId();
  const expectHeaderId = useId();
  const expectValueId = useId();
  const expectJsonPathId = useId();
  const expectJsonValueId = useId();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [method, setMethod] = useState<(typeof METHODS)[number]>("GET");
  const [expectedStatus, setExpectedStatus] = useState("200");
  const [intervalSeconds, setIntervalSeconds] = useState(300);
  const [headerName, setHeaderName] = useState("");
  const [headerValue, setHeaderValue] = useState("");
  const [body, setBody] = useState("");
  const [expectHeader, setExpectHeader] = useState("");
  const [expectValue, setExpectValue] = useState("");
  const [expectJsonPath, setExpectJsonPath] = useState("");
  const [expectJsonValue, setExpectJsonValue] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const ready = Boolean(name.trim() && url.trim());

  async function submit() {
    if (!ready || busy) {
      return;
    }
    const status = Number(expectedStatus);
    const headers: Record<string, string> = {};
    if (headerName.trim() && headerValue.trim()) {
      headers[headerName.trim()] = headerValue.trim();
    }
    const payload = BODY_METHODS.has(method) ? body.trim() : "";
    if (payload) {
      try {
        JSON.parse(payload);
      } catch {
        setLocalError("JSON body must be valid JSON.");
        return;
      }
    }
    setLocalError(null);
    const ok = await onSave({
      name: name.trim(),
      url: url.trim(),
      method,
      expectedStatus: Number.isInteger(status) ? status : 200,
      intervalSeconds,
      headers: Object.keys(headers).length ? headers : undefined,
      body: payload || undefined,
      expectHeader: expectHeader.trim() || undefined,
      expectValue: expectValue.trim() || undefined,
      expectJsonPath: expectJsonPath.trim() || undefined,
      expectJsonValue: expectJsonValue.trim() || undefined,
    });
    if (ok) {
      onClose();
    }
  }

  return (
    <SideSheet label="Add check" onClose={onClose}>
      <SheetHeader
        eyebrow="Checks"
        title="Watch a URL"
        description="ProdTruth will call this address on a schedule and write the result as a log."
        onClose={onClose}
      />
      <SheetBody>
        {error || localError ? <ErrorBanner message={error ?? localError ?? ""} /> : null}
        <Field label="Name" htmlFor={nameId}>
          <Input
            id={nameId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="API health"
            disabled={busy}
            className="h-10"
          />
        </Field>
        <Field label="URL" htmlFor={urlId}>
          <Input
            id={urlId}
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://api.example.com/health"
            disabled={busy}
            className="h-10 font-mono"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Method" htmlFor={methodId}>
            <select
              id={methodId}
              value={method}
              onChange={(event) =>
                setMethod(event.target.value as (typeof METHODS)[number])
              }
              disabled={busy}
              className="h-10 w-full rounded-md border border-hairline-strong bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
            >
              {METHODS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Expected status" htmlFor={statusId}>
            <Input
              id={statusId}
              inputMode="numeric"
              value={expectedStatus}
              onChange={(event) => setExpectedStatus(event.target.value)}
              disabled={busy}
              className="h-10 font-mono"
            />
          </Field>
        </div>
        <Field label="How often" htmlFor={intervalId}>
          <select
            id={intervalId}
            value={intervalSeconds}
            onChange={(event) => setIntervalSeconds(Number(event.target.value))}
            disabled={busy}
            className="h-10 w-full rounded-md border border-hairline-strong bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {INTERVALS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Header name" htmlFor={headerNameId}>
            <Input
              id={headerNameId}
              value={headerName}
              onChange={(event) => setHeaderName(event.target.value)}
              placeholder="Authorization"
              disabled={busy}
              className="h-10"
            />
          </Field>
          <Field label="Header value" htmlFor={headerValueId}>
            <Input
              id={headerValueId}
              value={headerValue}
              onChange={(event) => setHeaderValue(event.target.value)}
              placeholder="Bearer token"
              disabled={busy}
              className="h-10 font-mono"
            />
          </Field>
        </div>
        {BODY_METHODS.has(method) ? (
          <Field label="JSON body" htmlFor={bodyId}>
            <textarea
              id={bodyId}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder='{"ok":true}'
              disabled={busy}
              rows={5}
              className="min-h-24 w-full rounded-md border border-input bg-card px-3 py-2 font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50"
            />
          </Field>
        ) : null}
        <p className="text-xs font-medium text-muted-foreground">Pass if</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Response header" htmlFor={expectHeaderId}>
            <Input
              id={expectHeaderId}
              value={expectHeader}
              onChange={(event) => setExpectHeader(event.target.value)}
              placeholder="content-type"
              disabled={busy}
              className="h-10 font-mono"
            />
          </Field>
          <Field label="Equals" htmlFor={expectValueId}>
            <Input
              id={expectValueId}
              value={expectValue}
              onChange={(event) => setExpectValue(event.target.value)}
              placeholder="application/json"
              disabled={busy}
              className="h-10 font-mono"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="JSON path" htmlFor={expectJsonPathId}>
            <Input
              id={expectJsonPathId}
              value={expectJsonPath}
              onChange={(event) => setExpectJsonPath(event.target.value)}
              placeholder="ok"
              disabled={busy}
              className="h-10 font-mono"
            />
          </Field>
          <Field label="Equals" htmlFor={expectJsonValueId}>
            <Input
              id={expectJsonValueId}
              value={expectJsonValue}
              onChange={(event) => setExpectJsonValue(event.target.value)}
              placeholder="true"
              disabled={busy}
              className="h-10 font-mono"
            />
          </Field>
        </div>
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="sm"
          className="flex-1"
          disabled={busy || !ready}
          onClick={() => void submit()}
        >
          {busy ? "Saving..." : "Save"}
        </Button>
      </SheetFooter>
    </SideSheet>
  );
}

export function CheckDetailSheet({
  check,
  canManage,
  busy,
  error,
  nestedOpen,
  onClose,
  onRun,
  onScan,
  onPressure,
  onToggle,
  onRemove,
}: {
  check: ProbeCheck;
  canManage: boolean;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onRun: () => void;
  onScan: () => void;
  onPressure: () => void;
  onToggle: (enabled: boolean) => void;
  onRemove: () => void;
}) {
  return (
    <SideSheet label={check.name} onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Check"
        title={check.name}
        description={`${check.method} ${check.url}`}
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <dl className="space-y-3 text-sm">
          <Row label="Last run">
            {check.lastRunAt ? formatRelative(check.lastRunAt) : "Not yet"}
          </Row>
          <Row label="Result">
            {check.lastOk === null
              ? "Waiting"
              : check.lastOk
                ? `${check.lastStatusCode ?? "ok"} in ${formatMs(check.lastDurationMs ?? 0)}`
                : `${check.lastStatusCode || "failed"}`}
          </Row>
          <Row label="Schedule">
            {INTERVALS.find((item) => item.value === check.intervalSeconds)?.label ??
              `Every ${check.intervalSeconds}s`}
          </Row>
          {check.expectHeader ? (
            <Row label="Header">
              {check.expectHeader}
              {check.expectValue ? ` = ${check.expectValue}` : " present"}
            </Row>
          ) : null}
          {check.expectJsonPath ? (
            <Row label="JSON">
              {check.expectJsonPath}
              {check.expectJsonValue ? ` = ${check.expectJsonValue}` : " present"}
            </Row>
          ) : null}
        </dl>
        {canManage ? (
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              className="size-4 rounded border-hairline-strong"
              checked={check.enabled}
              disabled={busy}
              onChange={(event) => onToggle(event.target.checked)}
            />
            Run on a schedule
          </label>
        ) : null}
      </SheetBody>
      {canManage ? (
        <SheetFooter>
          <div className="flex w-full flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={onRun}>
              Run now
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={onScan}>
              Scan
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={onPressure}>
              Pressure
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="ml-auto"
              disabled={busy}
              onClick={onRemove}
            >
              Remove
            </Button>
          </div>
        </SheetFooter>
      ) : null}
    </SideSheet>
  );
}

export function PressureSheet({
  checkName,
  busy,
  error,
  onBack,
  onStart,
}: {
  checkName: string;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onStart: (concurrency: number, durationSeconds: number) => void;
}) {
  const [concurrency, setConcurrency] = useState<(typeof CONCURRENCY)[number]>(1);
  const [durationSeconds, setDurationSeconds] = useState<(typeof DURATIONS)[number]>(15);

  return (
    <SideSheet label="Pressure test" onClose={onBack} layer="nested">
      <SheetHeader
        eyebrow="Pressure"
        title={`Hit ${checkName}`}
        description="This sends real requests to the URL you saved. Confirm you own it."
        onClose={onBack}
        back
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-muted-foreground">Concurrent requests</legend>
          <div className="flex gap-2">
            {CONCURRENCY.map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={concurrency === value ? "default" : "outline"}
                disabled={busy}
                onClick={() => setConcurrency(value)}
              >
                {value}
              </Button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-muted-foreground">Duration</legend>
          <div className="flex gap-2">
            {DURATIONS.map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={durationSeconds === value ? "default" : "outline"}
                disabled={busy}
                onClick={() => setDurationSeconds(value)}
              >
                {value}s
              </Button>
            ))}
          </div>
        </fieldset>
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onBack}>
          Back
        </Button>
        <Button
          size="sm"
          className="flex-1"
          disabled={busy}
          onClick={() => onStart(concurrency, durationSeconds)}
        >
          {busy ? "Starting..." : "Run pressure test"}
        </Button>
      </SheetFooter>
    </SideSheet>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-all text-foreground">{children}</dd>
    </div>
  );
}
