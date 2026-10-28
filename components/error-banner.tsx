export function ErrorBanner({ message }: { message: string }) {
  return (
    <p
      className="rounded-md border border-destructive/30 bg-status-critical px-3 py-2 text-sm text-status-critical-fg"
      role="alert"
    >
      {message}
    </p>
  );
}
