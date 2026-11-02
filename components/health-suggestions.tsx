import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import type { PulseSuggestion } from "@/lib/types";

export function HealthSuggestions({
  items,
}: {
  items: Array<PulseSuggestion & { projectName?: string; href?: string }>;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="glass-panel mb-4 overflow-hidden rounded-xl">
      <div className="border-b border-hairline px-4 py-2.5">
        <h2 className="text-sm font-semibold text-foreground">Suggestions</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          From the latest pulse. Fix these first.
        </p>
      </div>
      <ul className="divide-y divide-hairline">
        {items.map((item) => {
          const title = item.projectName ? `${item.projectName}: ${item.title}` : item.title;
          return (
            <li key={`${item.projectName ?? ""}:${item.id}`}>
              {item.href ? (
                <Link
                  href={item.href}
                  className="flex items-start gap-3 px-4 py-3 outline-none transition-colors hover:bg-muted/30 focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">{title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {item.detail}
                    </span>
                  </span>
                  <ChevronRightIcon
                    className="mt-1 size-3.5 shrink-0 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                </Link>
              ) : (
                <div className="px-4 py-3">
                  <p className="text-sm font-medium text-foreground">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
