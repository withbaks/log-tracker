import { cn } from "cn";
import { levelClassName } from "@/lib/levels";

export function LevelBadge({ level }: { level: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-14 items-center justify-center rounded-md px-2 py-0.5 text-[11px] font-medium capitalize",
        levelClassName(level),
      )}
    >
      {level}
    </span>
  );
}
