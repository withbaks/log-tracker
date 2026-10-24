"use client";

import type { LogFilters } from "@/lib/types";
import { LOG_LEVELS } from "@/lib/types";

const RANGES: { value: LogFilters["range"]; label: string }[] = [
  { value: "15m", label: "15m" },
  { value: "1h", label: "1h" },
  { value: "24h", label: "24h" },
  { value: "7d", label: "7d" },
  { value: "all", label: "All" },
];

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
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">Search messages</span>
        <input
          value={filters.q}
          onChange={(event) => onChange({ ...filters, q: event.target.value })}
          placeholder="Search log messages"
          className="w-full rounded-lg border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-stone-100 outline-none placeholder:text-stone-500 focus:border-lime-300/60"
        />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
        <select
          value={filters.level}
          onChange={(event) => onChange({ ...filters, level: event.target.value })}
          className="rounded-lg border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-stone-100 outline-none focus:border-lime-300/60"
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
          className="rounded-lg border border-stone-800 bg-stone-950 px-3 py-2 text-sm text-stone-100 outline-none focus:border-lime-300/60"
        >
          <option value="">All services</option>
          {services.map((service) => (
            <option key={service} value={service}>
              {service}
            </option>
          ))}
        </select>
        <div className="col-span-2 flex rounded-lg border border-stone-800 bg-stone-950 p-1 sm:col-span-1">
          {RANGES.map((range) => (
            <button
              key={range.value}
              type="button"
              onClick={() => onChange({ ...filters, range: range.value })}
              className={`flex-1 rounded-md px-2 py-1 text-xs font-medium ${
                filters.range === range.value
                  ? "bg-lime-300 text-stone-950"
                  : "text-stone-400 hover:text-stone-100"
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
