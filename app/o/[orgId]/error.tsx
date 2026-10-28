"use client";

import { Button } from "@/components/ui/button";

export default function OrganizationError({ reset }: { reset: () => void }) {
  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">
        Could not load this team
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        The request failed. Try again, or switch to another team from the header.
      </p>
      <Button type="button" className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
