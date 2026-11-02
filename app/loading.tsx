import { OverviewSkeleton, ShellSkeleton } from "@/components/layout/skeletons";

export default function Loading() {
  return (
    <ShellSkeleton>
      <OverviewSkeleton />
    </ShellSkeleton>
  );
}
