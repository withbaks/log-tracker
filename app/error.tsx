"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-stone-50">Something went wrong</h1>
      <p className="mt-3 text-sm leading-6 text-stone-400">
        The page could not be loaded. Try again, or go back to the home screen.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-lime-200"
      >
        Try again
      </button>
    </main>
  );
}
