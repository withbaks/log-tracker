"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { SetupSnippet } from "@/components/setup-snippet";
import {
  useWorkspaceSession,
  useWorkspaceSessionSetter,
} from "@/components/workspace-shell";
import { ApiError, getWorkspace, rotateWorkspaceKey } from "@/lib/api";
import { saveSession, updateSessionApiKey } from "@/lib/session";
import type { Workspace } from "@/lib/types";

export default function SettingsPage() {
  const session = useWorkspaceSession();
  const setSession = useWorkspaceSessionSetter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [apiKey, setApiKey] = useState(session.apiKey ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const next = await getWorkspace(session.workspaceId, session.dashboardToken);
        if (!cancelled) {
          setWorkspace(next);
          setError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : "Could not load settings.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [session.dashboardToken, session.workspaceId]);

  async function rotate() {
    setRotating(true);
    setError(null);
    try {
      const next = await rotateWorkspaceKey(session.workspaceId, session.dashboardToken);
      setWorkspace(next);
      if (next.apiKey) {
        const updated = {
          ...session,
          apiKey: next.apiKey,
          apiKeyPrefix: next.apiKeyPrefix,
          ingestUrl: next.ingestUrl,
        };
        setApiKey(next.apiKey);
        updateSessionApiKey(session.workspaceId, next.apiKey, next.apiKeyPrefix);
        saveSession(updated);
        setSession(updated);
        setRevealed(true);
      }
      setConfirmRotate(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not rotate the API key.");
    } finally {
      setRotating(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded bg-stone-800" />
        <div className="h-40 animate-pulse rounded-xl bg-stone-900" />
        <div className="h-40 animate-pulse rounded-xl bg-stone-900" />
      </div>
    );
  }

  if (error && !workspace) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-6 text-sm text-rose-200">
        {error}
      </div>
    );
  }

  const ingestUrl = workspace?.ingestUrl ?? session.ingestUrl;
  const prefix = workspace?.apiKeyPrefix ?? session.apiKeyPrefix;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-stone-50">Settings</h1>
        <p className="mt-1 text-sm text-stone-400">
          Copy the ingest URL and API key, then paste the setup snippet into your app.
        </p>
      </div>

      {error ? (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      <section className="rounded-xl border border-stone-800 bg-stone-950/70 p-5">
        <h2 className="text-sm font-medium text-stone-200">Workspace</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Name" value={workspace?.name ?? session.name} />
          <Field label="Workspace ID" value={session.workspaceId} copy />
        </dl>
      </section>

      <section className="rounded-xl border border-stone-800 bg-stone-950/70 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-sm font-medium text-stone-200">Ingest URL</h2>
            <p className="mt-1 text-sm text-stone-500">POST JSON log entries to this endpoint.</p>
          </div>
          <CopyButton value={ingestUrl} />
        </div>
        <p className="mt-4 break-all rounded-lg bg-stone-900 px-3 py-2 font-mono text-sm text-lime-100">
          {ingestUrl}
        </p>
      </section>

      <section className="rounded-xl border border-stone-800 bg-stone-950/70 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-sm font-medium text-stone-200">API key</h2>
            <p className="mt-1 text-sm text-stone-500">
              Send this as a Bearer token or an X-Api-Key header. Rotating it immediately invalidates the old key.
            </p>
          </div>
          {apiKey ? <CopyButton value={apiKey} /> : null}
        </div>
        <p className="mt-4 break-all rounded-lg bg-stone-900 px-3 py-2 font-mono text-sm text-lime-100">
          {apiKey
            ? revealed
              ? apiKey
              : `${prefix}${"•".repeat(18)}`
            : `${prefix}... (not stored in this browser)`}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {apiKey ? (
            <button
              type="button"
              onClick={() => setRevealed((value) => !value)}
              className="rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-200 hover:bg-stone-900"
            >
              {revealed ? "Hide key" : "Reveal key"}
            </button>
          ) : (
            <p className="text-sm text-stone-400">
              This browser does not have the full key. Rotate it to issue a new one you can copy.
            </p>
          )}
          {confirmRotate ? (
            <>
              <button
                type="button"
                onClick={() => void rotate()}
                disabled={rotating}
                className="rounded-md bg-rose-400 px-3 py-1.5 text-xs font-semibold text-stone-950 hover:bg-rose-300 disabled:opacity-60"
              >
                {rotating ? "Rotating..." : "Confirm rotate"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRotate(false)}
                className="rounded-md px-3 py-1.5 text-xs text-stone-400 hover:text-stone-100"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRotate(true)}
              className="rounded-md border border-stone-700 px-3 py-1.5 text-xs text-stone-200 hover:bg-stone-900"
            >
              Rotate key
            </button>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-stone-800 bg-stone-950/70 p-5">
        <h2 className="text-sm font-medium text-stone-200">Setup example</h2>
        <p className="mt-1 mb-4 text-sm text-stone-500">
          Required fields are <code className="text-stone-300">message</code>. Optional:{" "}
          <code className="text-stone-300">timestamp</code>, <code className="text-stone-300">level</code>,{" "}
          <code className="text-stone-300">service</code>, and <code className="text-stone-300">metadata</code>.
        </p>
        <SetupSnippet ingestUrl={ingestUrl} apiKey={apiKey || undefined} />
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  copy,
}: {
  label: string;
  value: string;
  copy?: boolean;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
        {copy ? <CopyButton value={value} label="Copy ID" className="text-xs text-lime-300 hover:text-lime-200" /> : null}
      </div>
      <p className="break-all font-mono text-sm text-stone-100">{value}</p>
    </div>
  );
}
