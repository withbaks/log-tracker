"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { FileText, FolderKanban, Settings, Users } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { navFor } from "@/components/layout/nav-config";

export function CommandMenu({
  open,
  onOpenChange,
  orgId,
  projectId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string;
  projectId?: string;
}) {
  const router = useRouter();
  const groups = navFor(orgId, projectId);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const icons = {
    Logs: FileText,
    Settings,
    Projects: FolderKanban,
    "Team settings": Users,
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search pages..." />
      <CommandList>
        <CommandEmpty>No matching pages.</CommandEmpty>
        {groups.map((group) => (
          <CommandGroup key={group.title} heading={group.title}>
            {group.items.map((item) => {
              const Icon = icons[item.title as keyof typeof icons] ?? FolderKanban;
              return (
                <CommandItem
                  key={item.href}
                  value={item.title}
                  onSelect={() => {
                    onOpenChange(false);
                    router.push(item.href);
                  }}
                >
                  <Icon />
                  {item.title}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
