"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="atmosphere-workspace relative flex h-dvh items-center justify-center overflow-hidden px-4">
      <div className="glass-panel relative z-10 w-full max-w-md rounded-2xl p-5 text-center sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The page could not be loaded. Try again, or go back to the home screen.
        </p>
        <Button type="button" className="mt-6" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
