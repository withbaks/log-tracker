export default function Loading() {
  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      <div className="hidden w-60 shrink-0 border-r border-sidebar-border bg-sidebar md:block" />
      <div className="atmosphere-workspace relative min-h-0 min-w-0 flex-1">
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground" role="status">
            Loading...
          </p>
        </div>
      </div>
    </div>
  );
}
