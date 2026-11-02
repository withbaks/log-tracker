"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopHeader, type HeaderProject, type HeaderTeam } from "@/components/layout/top-header";
import { CommandMenu } from "@/components/command-menu";
import { pageTitleFor } from "@/components/layout/nav-config";
import { cn } from "cn";

const SIDEBAR_KEY = "logtrail-sidebar-collapsed";

export function AppShell({
  children,
  email,
  orgId,
  teamName,
  teams,
  projectId,
  projects,
  ingestLabel,
  ingestOk,
  onSwitchTeam,
  onSwitchProject,
  onSignOut,
}: {
  children: React.ReactNode;
  email?: string;
  orgId: string;
  teamName: string;
  teams: HeaderTeam[];
  projectId?: string;
  projects: HeaderProject[];
  ingestLabel: string;
  ingestOk: boolean;
  onSwitchTeam: (id: string) => void;
  onSwitchProject: (id: string) => void;
  onSignOut: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const projectName = projects.find((project) => project.id === projectId)?.name;

  function switchProjectKeepingPage(nextId: string) {
    if (projectId && pathname === `/o/${orgId}/p/${projectId}/settings`) {
      router.push(`/o/${orgId}/p/${nextId}/settings`);
      return;
    }
    if (projectId && pathname === `/o/${orgId}/p/${projectId}/checks`) {
      router.push(`/o/${orgId}/p/${nextId}/checks`);
      return;
    }
    onSwitchProject(nextId);
  }
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SIDEBAR_KEY);
      if (stored === "1") setSidebarCollapsed(true);
    } catch {
      /* ignore */
    }
  }, []);

  React.useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  function setCollapsed(next: boolean) {
    setSidebarCollapsed(next);
    try {
      window.localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:border focus:border-hairline-strong focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:text-foreground"
      >
        Skip to main content
      </a>
      <AppSidebar
        orgId={orgId}
        projectId={projectId}
        projectName={projectName}
        projects={projects}
        ingestLabel={ingestLabel}
        ingestOk={ingestOk}
        onSearchOpen={() => setCommandOpen(true)}
        onSwitchProject={switchProjectKeepingPage}
        collapsed={sidebarCollapsed}
        className="hidden md:flex"
      />

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          />
          <AppSidebar
            orgId={orgId}
            projectId={projectId}
            projectName={projectName}
            projects={projects}
            ingestLabel={ingestLabel}
            ingestOk={ingestOk}
            onSwitchProject={switchProjectKeepingPage}
            onSearchOpen={() => {
              setMobileNavOpen(false);
              setCommandOpen(true);
            }}
            onNavigate={() => setMobileNavOpen(false)}
            className="relative z-50 h-dvh max-w-[85vw] border-r border-sidebar-border"
          />
        </div>
      ) : null}

      <div
        className={cn(
          "atmosphere-workspace animate-sheet flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
          sidebarCollapsed ? "md:ml-0" : "",
        )}
      >
        <div
          className="atmosphere-bloom pointer-events-none absolute inset-x-0 top-0 h-[38%] animate-bloom"
          aria-hidden="true"
          style={{
            background:
              "linear-gradient(to bottom, var(--atmosphere-from), transparent 100%)",
          }}
        />
        <TopHeader
          email={email}
          orgId={orgId}
          teamName={teamName}
          teams={teams}
          projectId={projectId}
          projects={projects}
          pageTitle={pageTitleFor(pathname)}
          onSwitchTeam={onSwitchTeam}
          onSwitchProject={onSwitchProject}
          onSignOut={onSignOut}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setCollapsed(!sidebarCollapsed)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenSearch={() => setCommandOpen(true)}
        />
        <main
          id="main-content"
          aria-label="Dashboard content"
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pt-2 pb-4 sm:px-6 sm:pt-2.5 sm:pb-5"
        >
          {children}
        </main>
      </div>

      <CommandMenu
        open={commandOpen}
        onOpenChange={setCommandOpen}
        orgId={orgId}
        projectId={projectId}
        projectName={projectName}
      />
    </div>
  );
}
