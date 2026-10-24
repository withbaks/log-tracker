import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-stone-50">Page not found</h1>
      <p className="mt-3 text-sm text-stone-400">That route does not exist in Logtrail.</p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-lime-300 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-lime-200"
      >
        Back home
      </Link>
    </main>
  );
}
