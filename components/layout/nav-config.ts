import type { LucideIcon } from "lucide-react";
import { ActivityIcon, FileText, LayoutDashboard, Settings, Users } from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
};

export type NavGroup = {
  title?: string;
  nested?: boolean;
  pin?: "bottom";
  items: NavItem[];
};

export function navFor(
  orgId: string,
  projectId?: string,
  projectName?: string,
): NavGroup[] {
  const groups: NavGroup[] = [
    {
      items: [
        {
          title: "Overview",
          href: `/o/${orgId}`,
          icon: LayoutDashboard,
        },
      ],
    },
  ];

  if (projectId) {
    groups.push({
      title: projectName?.trim() || "This project",
      nested: true,
      items: [
        {
          title: "Logs",
          href: `/o/${orgId}/p/${projectId}`,
          icon: FileText,
        },
        {
          title: "Checks",
          href: `/o/${orgId}/p/${projectId}/checks`,
          icon: ActivityIcon,
        },
        {
          title: "Settings",
          href: `/o/${orgId}/p/${projectId}/settings`,
          icon: Settings,
        },
      ],
    });
  }

  groups.push({
    pin: "bottom",
    items: [
      {
        title: "Team",
        href: `/o/${orgId}/settings`,
        icon: Users,
      },
    ],
  });

  return groups;
}

export function navItemActive(
  pathname: string,
  href: string,
  orgId: string,
  projectId?: string,
): boolean {
  if (href === `/o/${orgId}` || (projectId && href === `/o/${orgId}/p/${projectId}`)) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function pageTitleFor(pathname: string): string {
  if (pathname.endsWith("/checks") && pathname.includes("/p/")) {
    return "Checks";
  }
  if (pathname.endsWith("/settings") && pathname.includes("/p/")) {
    return "Settings";
  }
  if (pathname.endsWith("/settings")) {
    return "Team";
  }
  if (pathname.includes("/p/")) {
    return "Logs";
  }
  return "Overview";
}
