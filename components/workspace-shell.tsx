"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { openWorkspace } from "@/lib/api";
import { ApiError } from "@/lib/api";
import { getSession, saveSession, workspaceFromCreate, type StoredSession } from "@/lib/session";

type WorkspaceContextValue = {
  session: StoredSession;
  setSession: (session: StoredSession) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspaceSession(): StoredSession {
  const value = useContext(WorkspaceContext);
  if (!value) {
    throw new Error("Workspace session is not available.");
  }
  return value.session;
}

export function useWorkspaceSessionSetter() {
  const value = useContext(WorkspaceContext);
  if (!value) {
    throw new Error("Workspace session is not available.");
  }
  return value.setSession;
}

export function WorkspaceShell({
  workspaceId,
  children,
}: {
  workspaceId: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [session, setSession] = useState<StoredSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSession(getSession(workspaceId));
    setReady(true);
  }, [workspaceId]);

  const value = useMemo(
    () => (session ? { session, setSession } : null),
    [session],
  );

  if (!ready) {
    return <ShellSkeleton />;
  }

  if (!session) {
    return (
      <UnlockForm
        workspaceId={workspaceId}
        onUnlock={(next) => {
          saveSession(next);
          setSession(next);
        }}
      />
    );
  }

  const settingsActive = pathname?.endsWith("/settings");

  return (
    <WorkspaceContext.Provider value={value}>
      <div className="min-h-full">
        <header className="sticky top-0 z-20 border-b border-stone-800/80 bg-stone-950/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <Link href="/" className="text-[11px] uppercase tracking-[0.2em] text-lime-300">
                Logtrail
              </Link>
              <p className="truncate text-sm font-medium text-stone-100">{session.name}</p>
            </div>
            <nav className="flex items-center gap-1 text-sm">
              <Link
                href={`/w/${workspaceId}`}
                className={navClass(!settingsActive)}
              >
                Logs
              </Link>
              <Link
                href={`/w/${workspaceId}/settings`}
                className={navClass(Boolean(settingsActive))}
              >
                Settings
              </Link>
            </nav>
          </div>
        </header>
        <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
      </div>
    </WorkspaceContext.Provider>
  );
}

function navClass(active: boolean): string {
  return `rounded-md px-3 py-1.5 ${
    active ? "bg-stone-800 text-stone-50" : "text-stone-400 hover:bg-stone-900 hover:text-stone-100"
  }`;
}

function UnlockForm({
  workspaceId,
  onUnlock,
}: {
  workspaceId: string;
  onUnlock: (session: StoredSession) => void;
}) {
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const workspace = await openWorkspace(workspaceId, apiKey.trim());
      onUnlock({
        ...workspaceFromCreate(workspace),
        apiKey: apiKey.trim(),
      });
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not open this workspace.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-16">
      <p className="text-[11px] uppercase tracking-[0.2em] text-lime-300">Logtrail</p>
      <h1 className="mt-3 text-2xl font-semibold text-stone-50">Open this workspace</h1>
      <p className="mt-2 text-sm leading-6 text-stone-400">
        Enter the API key for workspace <span className="font-mono text-stone-200">{workspaceId}</span>.
      </p>
      <form onSubmit={(event) => void onSubmit(event)} className="mt-6 space-y-4">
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
        {error ? (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-lime-200 disabled:opacity-60"
        >
          {submitting ? "Opening..." : "Open workspace"}
        </button>
      </form>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="h-10 w-48 animate-pulse rounded bg-stone-800" />
      <div className="mt-6 h-24 animate-pulse rounded-xl bg-stone-900" />
    </div>
  );
}
