"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsUpDownIcon, FolderKanbanIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { navFor, navItemActive, type NavGroup } from "@/components/layout/nav-config";
import type { HeaderProject } from "@/components/layout/top-header";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";

export function AppSidebar({
  orgId,
  projectId,
  projectName,
  projects = [],
  ingestLabel,
  ingestOk,
  onSearchOpen,
  onSwitchProject,
  onNavigate,
  className,
  collapsed = false,
}: {
  orgId: string;
  projectId?: string;
  projectName?: string;
  projects?: HeaderProject[];
  ingestLabel: string;
  ingestOk: boolean;
  onSearchOpen: () => void;
  onSwitchProject?: (id: string) => void;
  onNavigate?: () => void;
  className?: string;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const groups = navFor(orgId, projectId, projectName);
  const productLine = `ProdTruth © ${new Date().getFullYear()}`;

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col gap-3 overflow-hidden border-r border-sidebar-border bg-sidebar px-2 py-4 text-sidebar-foreground transition-[width] duration-200",
        collapsed ? "w-[3.75rem] items-center" : "w-56 px-3",
        className,
      )}
    >
      <div
        className={cn(
          "flex w-full items-start",
          collapsed ? "justify-center" : "px-1",
        )}
      >
        {!collapsed ? (
          <Link href="/" className="min-w-0 flex-1 px-1" onClick={() => onNavigate?.()}>
            <p className="text-base font-semibold tracking-tight text-foreground">
              ProdTruth
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Production logs</p>
          </Link>
        ) : (
          <Link
            href="/"
            className="flex size-8 items-center justify-center rounded-md text-sm font-semibold text-foreground"
            aria-label="ProdTruth"
            title="ProdTruth"
            onClick={() => onNavigate?.()}
          >
            P
          </Link>
        )}
      </div>

      <Button
        type="button"
        variant="outline"
        className={cn(
          "border-hairline-strong bg-card text-xs text-muted-foreground",
          collapsed ? "size-8 justify-center px-0" : "h-8 w-full justify-between px-2.5",
        )}
        onClick={onSearchOpen}
        aria-label="Open command palette"
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        title="Search (⌘K)"
      >
        <span className="inline-flex items-center gap-2">
          <SearchIcon className="size-3.5" aria-hidden="true" />
          {!collapsed ? <span>Search</span> : null}
        </span>
        {!collapsed ? (
          <kbd className="rounded-sm border border-hairline bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        ) : null}
      </Button>

      <nav
        aria-label="Primary"
        className={cn(
          "flex-1 overflow-y-auto pb-2",
          collapsed ? "w-full space-y-1" : "space-y-3",
        )}
      >
        {groups
          .filter((group) => group.pin !== "bottom")
          .map((group, index) => (
            <SidebarGroup
              key={group.items.map((item) => item.href).join("-")}
              group={group}
              index={index}
              orgId={orgId}
              projectId={projectId}
              projectName={projectName}
              projects={projects}
              pathname={pathname}
              collapsed={collapsed}
              onSwitchProject={onSwitchProject}
              onNavigate={onNavigate}
            />
          ))}
      </nav>

      <div
        className={cn(
          "mt-auto flex w-full flex-col gap-2 border-t border-sidebar-border",
          collapsed ? "items-center pt-2" : "px-0.5 pt-3",
        )}
      >
        {groups
          .filter((group) => group.pin === "bottom")
          .map((group) => (
            <SidebarGroup
              key={group.items.map((item) => item.href).join("-")}
              group={group}
              index={0}
              orgId={orgId}
              projectId={projectId}
              projectName={projectName}
              projects={projects}
              pathname={pathname}
              collapsed={collapsed}
              onSwitchProject={onSwitchProject}
              onNavigate={onNavigate}
            />
          ))}
        {collapsed ? (
          <div
            className="flex size-8 items-center justify-center rounded-md border border-hairline bg-card"
            title={ingestLabel}
            aria-label={ingestLabel}
          >
            <span
              className={cn(
                "size-2 rounded-full",
                ingestOk ? "bg-status-good-fg" : "bg-muted-foreground/50",
              )}
              aria-hidden="true"
            />
          </div>
        ) : (
          <div className="glass-panel rounded-lg px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  ingestOk ? "bg-status-good-fg" : "bg-muted-foreground/50",
                )}
                aria-hidden="true"
              />
              <p className="text-xs font-medium text-foreground">{ingestLabel}</p>
            </div>
            <p className="mt-1 pl-4 text-[11px] text-muted-foreground">{productLine}</p>
          </div>
        )}
      </div>
    </aside>
  );
}

function SidebarGroup({
  group,
  index,
  orgId,
  projectId,
  projectName,
  projects,
  pathname,
  collapsed,
  onSwitchProject,
  onNavigate,
}: {
  group: NavGroup;
  index: number;
  orgId: string;
  projectId?: string;
  projectName?: string;
  projects: HeaderProject[];
  pathname: string;
  collapsed: boolean;
  onSwitchProject?: (id: string) => void;
  onNavigate?: () => void;
}) {
  return (
    <div
      className={cn(
        index > 0 && !group.nested && "border-t border-sidebar-border",
        index > 0 && (collapsed ? "pt-1" : "pt-3"),
      )}
    >
      {group.nested && onSwitchProject ? (
        <div className={cn("mb-1.5", collapsed ? "flex justify-center" : "")}>
          <Combobox
            options={projects.map((project) => ({
              value: project.id,
              label: project.name,
            }))}
            value={projectId}
            onValueChange={(id) => {
              onSwitchProject(id);
              onNavigate?.();
            }}
            disabled={projects.length === 0}
            searchPlaceholder="Search projects..."
            emptyText="No projects yet."
            aria-label={`Switch project. Current project ${projectName ?? "none"}`}
            align="start"
            contentClassName="min-w-52"
            footer={
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-full justify-start rounded-md px-2 text-xs"
                asChild
              >
                <Link href={`/o/${orgId}`} onClick={() => onNavigate?.()}>
                  All projects
                </Link>
              </Button>
            }
            trigger={
              collapsed ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  role="combobox"
                  title={`Switch project. ${projectName ?? "No project"}`}
                  className="size-8 border-hairline-strong bg-card"
                >
                  <FolderKanbanIcon aria-hidden="true" className="size-3.5" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  title="Switch project"
                  className="h-auto w-full items-center gap-2 whitespace-normal px-2 py-1.5"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-foreground ring-1 ring-hairline">
                    <FolderKanbanIcon aria-hidden="true" className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                      Project
                    </span>
                    <span className="block truncate text-sm font-medium text-foreground">
                      {group.title}
                    </span>
                  </span>
                  <ChevronsUpDownIcon
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted-foreground"
                  />
                </Button>
              )
            }
          />
        </div>
      ) : group.nested && group.title && !collapsed ? (
        <p
          className="mb-1 truncate px-2 text-xs font-medium text-foreground"
          title={group.title}
        >
          {group.title}
        </p>
      ) : null}
      <ul
        className={cn(
          "space-y-0.5",
          collapsed && "flex flex-col items-center",
          !collapsed && group.nested && "ml-2 border-l border-sidebar-border pl-1.5",
        )}
      >
        {group.items.map((item) => {
          const active = navItemActive(pathname, item.href, orgId, projectId);
          return (
            <li key={item.href} className={cn(collapsed && "w-full")}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={item.title}
                aria-label={item.title}
                onClick={() => onNavigate?.()}
                className={cn(
                  "flex items-center rounded-md text-sm transition-colors",
                  collapsed
                    ? "mx-auto size-8 justify-center"
                    : "gap-2 px-2 py-1.5",
                  active
                    ? "bg-secondary font-medium text-foreground"
                    : "text-sidebar-foreground hover:bg-secondary/80 hover:text-foreground",
                )}
              >
                <item.icon
                  className={cn(
                    "size-3.5 shrink-0",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                {!collapsed ? <span>{item.title}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
