"use client";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-5 py-10 text-center">
      <h1 className="text-lg font-medium text-rose-100">Could not load this workspace</h1>
      <p className="mt-2 text-sm text-rose-200/80">The request failed. Secrets are never shown in error messages.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 rounded-md bg-lime-300 px-3 py-1.5 text-sm font-semibold text-stone-950"
      >
        Try again
      </button>
    </div>
  );
}
