import type { ReactNode } from "react";
import { LogListSkeleton } from "@/components/log-list";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "cn";

export function ShellSkeleton({
  email,
  children,
}: {
  email?: string;
  children: ReactNode;
}) {
  const initials = (email || "P").split("@")[0].slice(0, 2).toUpperCase();

  return (
    <div
      className="flex h-dvh overflow-hidden bg-canvas text-foreground"
      role="status"
      aria-live="polite"
      aria-label="Loading dashboard"
    >
      <aside className="hidden h-full w-56 shrink-0 flex-col gap-3 border-r border-sidebar-border bg-sidebar px-3 py-4 md:flex">
        <div className="px-1">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mt-2 h-3 w-24" />
        </div>
        <Skeleton className="h-8 w-full rounded-md" />
        <div className="space-y-1.5 pt-1">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="ml-2 h-8 w-[calc(100%-0.5rem)]" />
          <Skeleton className="ml-2 h-8 w-[calc(100%-0.5rem)]" />
          <Skeleton className="ml-2 h-8 w-[calc(100%-0.5rem)]" />
        </div>
        <div className="mt-auto space-y-2 border-t border-sidebar-border pt-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      </aside>
      <div className="atmosphere-workspace relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex min-h-12 shrink-0 items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <Skeleton className="h-6 w-28" />
          <div className="flex items-center gap-2">
            <Skeleton className="hidden h-7 w-24 rounded-full sm:block" />
            <Skeleton className="hidden h-7 w-24 rounded-full sm:block" />
            <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-muted-foreground">
              {initials}
            </span>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-4 sm:px-6 sm:pt-2.5 sm:pb-5">
          {children}
        </main>
      </div>
    </div>
  );
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-8 w-28" />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="glass-panel space-y-3 rounded-xl p-4">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-24 w-full rounded-lg" />
            <div className="flex gap-3">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-14" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LogsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-6 w-36 rounded-full" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-24" />
      </div>
      <LogListSkeleton />
    </div>
  );
}

export function PeopleListSkeleton() {
  return (
    <section className="glass-panel overflow-hidden rounded-xl">
      <div className="space-y-3 border-b border-hairline px-4 py-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-8 w-full" />
      </div>
      <ul className="divide-y divide-hairline">
        {Array.from({ length: 5 }).map((_, index) => (
          <li key={index} className="flex items-center gap-3 px-4 py-3.5">
            <Skeleton className="size-9 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-48 max-w-full" />
            </div>
            <Skeleton className="h-5 w-14" />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CredentialStripSkeleton({ columns = 3 }: { columns?: 2 | 3 }) {
  return (
    <section
      className={cn(
        "glass-panel grid divide-y divide-hairline overflow-hidden rounded-xl",
        columns === 3
          ? "md:grid-cols-3 md:divide-x md:divide-y-0"
          : "sm:grid-cols-2 sm:divide-x sm:divide-y-0",
      )}
    >
      {Array.from({ length: columns }).map((_, index) => (
        <div key={index} className="space-y-2 px-3.5 py-2.5">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-full" />
        </div>
      ))}
    </section>
  );
}

export function ProjectSettingsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-48 max-w-full" />
        </div>
        <Skeleton className="h-8 w-20" />
      </div>
      <CredentialStripSkeleton columns={3} />
      <section className="glass-panel overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
        <div className="flex items-start gap-3 px-3 py-5">
          <Skeleton className="size-8 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-56 max-w-full" />
            <Skeleton className="mt-2 h-8 w-32" />
          </div>
        </div>
      </section>
      <section className="glass-panel overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-44" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-48 max-w-full" />
          </div>
        </div>
      </section>
    </div>
  );
}

export function TeamSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-8 w-20" />
      </div>
      <CredentialStripSkeleton columns={2} />
      <PeopleListSkeleton />
    </div>
  );
}

export function ChecksSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-8 w-24" />
      </div>
      <section className="glass-panel overflow-hidden rounded-xl">
        <ul className="divide-y divide-hairline">
          {Array.from({ length: 4 }).map((_, index) => (
            <li key={index} className="flex items-center gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-56 max-w-full" />
              </div>
              <Skeleton className="h-5 w-14" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function pageSkeletonFor(pathname: string) {
  if (pathname.includes("/p/") && pathname.endsWith("/settings")) {
    return <ProjectSettingsSkeleton />;
  }
  if (pathname.includes("/p/") && pathname.endsWith("/checks")) {
    return <ChecksSkeleton />;
  }
  if (pathname.endsWith("/settings")) {
    return <TeamSkeleton />;
  }
  if (pathname.includes("/p/")) {
    return <LogsSkeleton />;
  }
  return <OverviewSkeleton />;
}
