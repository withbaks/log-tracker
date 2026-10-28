"use client";

import { SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "cn";
import type { LogFilters } from "@/lib/types";
import { LOG_LEVELS } from "@/lib/types";

const RANGES: { value: LogFilters["range"]; label: string }[] = [
  { value: "15m", label: "Last 15m" },
  { value: "1h", label: "Last hour" },
  { value: "24h", label: "Last 24h" },
  { value: "7d", label: "Last 7d" },
  { value: "all", label: "All time" },
];

const fieldClass =
  "h-8 rounded-md border border-hairline-strong bg-card px-2.5 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

export function LogFiltersForm({
  filters,
  services,
  onChange,
}: {
  filters: LogFilters;
  services: string[];
  onChange: (next: LogFilters) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-4 overflow-x-auto border-b border-hairline text-sm">
        {RANGES.map((range) => {
          const active = filters.range === range.value;
          return (
            <button
              key={range.value}
              type="button"
              onClick={() => onChange({ ...filters, range: range.value })}
              className={cn(
                "relative shrink-0 pb-2.5 font-medium",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {range.label}
              {active ? (
                <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground" />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search messages</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.q}
            onChange={(event) => onChange({ ...filters, q: event.target.value })}
            placeholder="Search logs"
            className="pl-8"
          />
        </label>
        <div className="flex gap-2">
          <select
            value={filters.level}
            onChange={(event) => onChange({ ...filters, level: event.target.value })}
            className={fieldClass}
            aria-label="Filter by level"
          >
            <option value="">All levels</option>
            {LOG_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
          <select
            value={filters.service}
            onChange={(event) => onChange({ ...filters, service: event.target.value })}
            className={fieldClass}
            aria-label="Filter by service"
          >
            <option value="">All services</option>
            {services.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
