import { levelClassName } from "@/lib/levels";

export function LevelBadge({ level }: { level: string }) {
  return (
    <span
      className={`inline-flex min-w-14 items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ${levelClassName(level)}`}
    >
      {level}
    </span>
  );
}
