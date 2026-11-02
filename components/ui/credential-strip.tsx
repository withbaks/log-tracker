"use client";

import type { ReactNode } from "react";
import { ChevronRightIcon } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { cn } from "cn";

export function CredentialStrip({
  columns,
  children,
}: {
  columns: 2 | 3;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "glass-panel grid divide-y divide-hairline overflow-hidden rounded-xl",
        columns === 3
          ? "md:grid-cols-3 md:divide-x md:divide-y-0"
          : "sm:grid-cols-2 sm:divide-x sm:divide-y-0",
      )}
    >
      {children}
    </section>
  );
}

export function CredentialCell({
  label,
  hint,
  value,
  display,
  copyLabel,
  onOpen,
  openLabel,
}: {
  label: string;
  hint?: string;
  value: string;
  display?: string;
  copyLabel: string;
  onOpen?: () => void;
  openLabel?: string;
}) {
  const shown = display ?? value;

  return (
    <div className="min-w-0 px-3.5 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            {label}
          </p>
          {hint ? (
            <p className="mt-0.5 text-xs leading-4 text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        {value ? <CopyButton icon value={value} label={copyLabel} /> : null}
      </div>
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={openLabel ?? `Open ${label}`}
          className="mt-1.5 flex w-full min-w-0 items-center gap-1.5 rounded-md py-0.5 text-left hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-foreground">
            {shown}
          </span>
          <ChevronRightIcon
            className="size-3.5 shrink-0 text-muted-foreground/50"
            aria-hidden="true"
          />
        </button>
      ) : (
        <p className="mt-1.5 truncate font-mono text-[12px] text-foreground">{shown}</p>
      )}
    </div>
  );
}
