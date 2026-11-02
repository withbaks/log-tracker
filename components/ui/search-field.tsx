"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { cn } from "cn";

export function SearchField({
  value,
  onChange,
  placeholder,
  compact,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  compact?: boolean;
  "aria-label": string;
}) {
  return (
    <div className="relative">
      <SearchIcon
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 text-muted-foreground",
          compact ? "left-2.5 size-3.5" : "left-3.5 size-4",
        )}
      />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={cn(
          "w-full border text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30",
          compact
            ? "h-8 rounded-md border-hairline-strong bg-card pr-8 pl-8"
            : "h-11 rounded-2xl border-hairline/80 bg-card/70 pr-10 pl-10 backdrop-blur-sm",
        )}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          className={cn(
            "absolute top-1/2 z-10 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground",
            compact ? "right-1.5" : "right-3",
          )}
          onClick={() => onChange("")}
        >
          <XIcon className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
