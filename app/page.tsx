"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { SetupSnippet } from "@/components/setup-snippet";
import { ApiError, createWorkspace, openWorkspace } from "@/lib/api";
import { saveSession, workspaceFromCreate } from "@/lib/session";
import type { Workspace } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "open">("create");
  const [name, setName] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Workspace | null>(null);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const workspace = await createWorkspace(name.trim());
      saveSession(workspaceFromCreate(workspace));
      setCreated(workspace);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create a workspace.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onOpen(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const workspace = await openWorkspace(workspaceId.trim(), apiKey.trim());
      saveSession({
        ...workspaceFromCreate(workspace),
        apiKey: apiKey.trim(),
      });
      router.push(`/w/${workspace.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not open that workspace.");
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <main className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-12">
        <p className="text-[11px] uppercase tracking-[0.2em] text-lime-300">Workspace ready</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-50">
          Copy the key, then send a log
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-400">
          This API key is shown in full now. Logtrail stores only a hash on the server. Save it before you leave this page.
        </p>
        <div className="mt-8 space-y-4">
          <Credential label="Workspace ID" value={created.id} />
          <Credential label="Ingest URL" value={created.ingestUrl} />
          <Credential label="API key" value={created.apiKey ?? ""} />
          <SetupSnippet ingestUrl={created.ingestUrl} apiKey={created.apiKey} />
        </div>
        <button
          type="button"
          onClick={() => router.push(`/w/${created.id}`)}
          className="mt-8 rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-lime-200"
        >
          Open dashboard
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto grid min-h-full max-w-6xl items-center gap-12 px-4 py-12 lg:grid-cols-[1.1fr_0.9fr]">
      <section>
        <p className="text-[11px] uppercase tracking-[0.2em] text-lime-300">Logtrail</p>
        <h1 className="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-stone-50 sm:text-5xl">
          A tiny inbox for logs from your apps
        </h1>
        <p className="mt-4 max-w-lg text-base leading-7 text-stone-400">
          Create a workspace, paste a short snippet, and watch JSON log entries arrive in reverse chronological order. Search, filter, and inspect metadata when something looks off.
        </p>
        <ol className="mt-8 space-y-3 text-sm text-stone-300">
          <li>1. Create a workspace and copy the ingest URL plus API key.</li>
          <li>2. Send logs with <code className="text-lime-200">timestamp</code>, <code className="text-lime-200">level</code>, <code className="text-lime-200">message</code>, <code className="text-lime-200">service</code>, and optional metadata.</li>
          <li>3. Open the dashboard as soon as the first entry lands.</li>
        </ol>
      </section>

      <section className="rounded-2xl border border-stone-800 bg-stone-950/80 p-5 shadow-2xl">
        <div className="mb-5 flex rounded-lg bg-stone-900 p-1">
          <ModeButton active={mode === "create"} onClick={() => setMode("create")}>
            Create workspace
          </ModeButton>
          <ModeButton active={mode === "open"} onClick={() => setMode("open")}>
            Open workspace
          </ModeButton>
        </div>

        {mode === "create" ? (
          <form onSubmit={(event) => void onCreate(event)} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-stone-400">Workspace name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="production-api"
                required
                maxLength={64}
                className="w-full rounded-lg border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-stone-100 outline-none placeholder:text-stone-600 focus:border-lime-300/60"
              />
            </label>
            {error ? <ErrorText message={error} /> : null}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-lime-200 disabled:opacity-60"
            >
              {submitting ? "Creating..." : "Create workspace"}
            </button>
          </form>
        ) : (
          <form onSubmit={(event) => void onOpen(event)} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-stone-400">Workspace ID</span>
              <input
                value={workspaceId}
                onChange={(event) => setWorkspaceId(event.target.value)}
                required
                className="w-full rounded-lg border border-stone-800 bg-stone-950 px-3 py-2 font-mono text-sm text-stone-100 outline-none focus:border-lime-300/60"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-stone-400">API key</span>
              <input
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                type="password"
                autoComplete="off"
                required
                className="w-full rounded-lg border border-stone-800 bg-stone-950 px-3 py-2 font-mono text-sm text-stone-100 outline-none focus:border-lime-300/60"
              />
            </label>
            {error ? <ErrorText message={error} /> : null}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-lime-200 disabled:opacity-60"
            >
              {submitting ? "Opening..." : "Open dashboard"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-md px-3 py-2 text-sm ${
        active ? "bg-stone-800 text-stone-50" : "text-stone-400 hover:text-stone-200"
      }`}
    >
      {children}
    </button>
  );
}

function Credential({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-800 bg-stone-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
        <CopyButton value={value} />
      </div>
      <p className="break-all font-mono text-sm text-lime-100">{value}</p>
    </div>
  );
}

function ErrorText({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
      {message}
    </p>
  );
}
