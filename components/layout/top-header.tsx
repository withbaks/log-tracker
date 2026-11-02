"use client";

import {
  CheckIcon,
  ChevronDownIcon,
  FolderKanbanIcon,
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  PanelLeftCloseIcon,
  PanelLeftIcon,
  SearchIcon,
  SunIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "cn";

export type HeaderTeam = { id: string; name: string };
export type HeaderProject = { id: string; name: string };

export function TopHeader({
  email,
  orgId,
  teamName,
  teams,
  projectId,
  projects,
  pageTitle,
  onSwitchTeam,
  onSwitchProject,
  onSignOut,
  sidebarCollapsed = false,
  onToggleSidebar,
  onOpenMobileNav,
  onOpenSearch,
}: {
  email?: string;
  orgId: string;
  teamName: string;
  teams: HeaderTeam[];
  projectId?: string;
  projects: HeaderProject[];
  pageTitle?: string;
  onSwitchTeam: (id: string) => void;
  onSwitchProject: (id: string) => void;
  onSignOut: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  onOpenMobileNav?: () => void;
  onOpenSearch?: () => void;
}) {
  const { theme, setTheme } = useTheme();
  const title = pageTitle ?? "Overview";
  const initials = (email || "L").split("@")[0].slice(0, 2).toUpperCase();
  const currentProject = projects.find((project) => project.id === projectId);

  return (
    <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-2 gap-y-2 border-b border-transparent bg-transparent px-4 py-2.5 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {onOpenMobileNav ? (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="shrink-0 border-hairline-strong md:hidden"
            aria-label="Open navigation"
            onClick={onOpenMobileNav}
          >
            <MenuIcon aria-hidden="true" />
          </Button>
        ) : null}

        {onToggleSidebar ? (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="hidden shrink-0 border-hairline-strong md:inline-flex"
            aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            title={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            onClick={onToggleSidebar}
          >
            {sidebarCollapsed ? (
              <PanelLeftIcon aria-hidden="true" />
            ) : (
              <PanelLeftCloseIcon aria-hidden="true" />
            )}
          </Button>
        ) : null}

        {onOpenSearch ? (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="shrink-0 border-hairline-strong md:hidden"
            aria-label="Open search"
            title="Search"
            onClick={onOpenSearch}
          >
            <SearchIcon aria-hidden="true" />
          </Button>
        ) : null}

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-sm">
            <li className="truncate font-medium text-foreground" aria-current="page">
              {title}
            </li>
          </ol>
        </nav>
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-end">
        <div className="flex min-w-0 items-center gap-0.5 rounded-full border border-hairline/70 bg-card/55 p-0.5 backdrop-blur-xl dark:border-hairline/60 dark:bg-black/30">
          <Combobox
            options={teams.map((team) => ({
              value: team.id,
              label: team.name,
            }))}
            value={orgId}
            onValueChange={onSwitchTeam}
            searchPlaceholder="Search teams..."
            emptyText="No teams found."
            aria-label={`Current team ${teamName}`}
            align="end"
            contentClassName="min-w-52"
            footer={
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-full justify-start rounded-md px-2 text-xs"
                asChild
              >
                <Link href="/">Manage teams</Link>
              </Button>
            }
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                role="combobox"
                className="hidden h-7 max-w-40 rounded-full text-foreground/70 hover:text-foreground sm:inline-flex"
                aria-label={`Current team ${teamName}. Open team switcher`}
              >
                <UsersIcon aria-hidden="true" className="size-3.5 shrink-0 opacity-50" />
                <span className="truncate text-[11px]">{teamName}</span>
                <ChevronDownIcon aria-hidden="true" className="size-3 opacity-50" />
              </Button>
            }
          />

          <span className="mx-0.5 hidden h-4 w-px bg-hairline sm:block" aria-hidden="true" />

          <Combobox
            options={projects.map((project) => ({
              value: project.id,
              label: project.name,
            }))}
            value={projectId}
            onValueChange={onSwitchProject}
            disabled={projects.length === 0}
            searchPlaceholder="Search projects..."
            emptyText="No projects yet."
            aria-label={`Current project ${currentProject?.name ?? "none"}`}
            align="end"
            contentClassName="min-w-52"
            footer={
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-full justify-start rounded-md px-2 text-xs"
                asChild
              >
                <Link href={`/o/${orgId}`}>All projects</Link>
              </Button>
            }
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                role="combobox"
                className="hidden h-7 max-w-40 rounded-full text-foreground/70 hover:text-foreground sm:inline-flex"
                aria-label="Current project. Open project switcher"
              >
                <FolderKanbanIcon aria-hidden="true" className="size-3.5 shrink-0 opacity-50" />
                <span className="truncate text-[11px]">
                  {currentProject?.name ?? "No project"}
                </span>
                <ChevronDownIcon aria-hidden="true" className="size-3 opacity-50" />
              </Button>
            }
          />

          <span className="mx-0.5 hidden h-4 w-px bg-hairline sm:block" aria-hidden="true" />

          <div className="hidden items-center sm:flex">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-full text-foreground/55 hover:text-foreground"
                  aria-label="Color theme"
                  title="Color theme"
                >
                  <SunIcon className="dark:hidden" aria-hidden="true" />
                  <MoonIcon className="hidden dark:block" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-40">
                <DropdownMenuLabel>Theme</DropdownMenuLabel>
                {(
                  [
                    { id: "system", label: "System", icon: MonitorIcon },
                    { id: "light", label: "Light", icon: SunIcon },
                    { id: "dark", label: "Dark", icon: MoonIcon },
                  ] as const
                ).map((opt) => (
                  <DropdownMenuItem
                    key={opt.id}
                    onClick={() => setTheme(opt.id)}
                    className={cn(theme === opt.id && "bg-secondary")}
                  >
                    <opt.icon aria-hidden="true" />
                    <span className="flex-1">{opt.label}</span>
                    {theme === opt.id ? (
                      <CheckIcon className="size-3.5 text-foreground" />
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <span className="mx-0.5 hidden h-4 w-px bg-hairline sm:block" aria-hidden="true" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="max-w-[10rem] gap-2 rounded-full text-foreground/75 hover:text-foreground sm:max-w-48"
                aria-label={email ? `Account menu for ${email}` : "Account menu"}
              >
                <span
                  className="flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-foreground ring-1 ring-hairline"
                  aria-hidden="true"
                >
                  {initials}
                </span>
                <span className="hidden truncate text-xs text-foreground sm:inline">
                  {email || "signed out"}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-56">
              <DropdownMenuLabel>Account</DropdownMenuLabel>
              <div className="px-2.5 pb-2 text-xs text-muted-foreground">
                <div className="truncate text-sm text-foreground">
                  {email || "not signed in"}
                </div>
                <div className="mt-0.5 truncate">Team: {teamName}</div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/">Teams</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onSignOut}>Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
