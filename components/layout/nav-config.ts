import type { LucideIcon } from "lucide-react";
import { FileText, FolderKanban, Settings, Users } from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

export function navFor(orgId: string, projectId?: string): NavGroup[] {
  const projectItems: NavItem[] = projectId
    ? [
        {
          title: "Logs",
          href: `/o/${orgId}/p/${projectId}`,
          icon: FileText,
        },
        {
          title: "Settings",
          href: `/o/${orgId}/p/${projectId}/settings`,
          icon: Settings,
        },
      ]
    : [];

  return [
    {
      title: "Overview",
      items: [
        {
          title: "Projects",
          href: `/o/${orgId}`,
          icon: FolderKanban,
        },
      ],
    },
    ...(projectItems.length > 0
      ? [{ title: "Project", items: projectItems }]
      : []),
    {
      title: "Team",
      items: [
        {
          title: "Team settings",
          href: `/o/${orgId}/settings`,
          icon: Users,
        },
      ],
    },
  ];
}

export function pageTitleFor(pathname: string): string {
  if (pathname.endsWith("/settings") && pathname.includes("/p/")) {
    return "Settings";
  }
  if (pathname.endsWith("/settings")) {
    return "Team";
  }
  if (pathname.includes("/p/")) {
    return "Logs";
  }
  return "Projects";
}
