"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { AGENT_APPS, getAgentPrompt } from "@/lib/agent-prompt";
import { cn } from "cn";

export function AgentPrompt({ ingestUrl }: { ingestUrl: string }) {
  const prompt = getAgentPrompt(ingestUrl);
  const [expanded, setExpanded] = useState(false);

  function openAgent(href: string) {
    void navigator.clipboard.writeText(prompt);
    window.open(href, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="glass-panel overflow-hidden rounded-xl">
      <div className="flex items-start justify-between gap-3 border-b border-hairline bg-well/50 px-3 py-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-foreground">For your agent</p>
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
            Opens the app with this prompt filled in. The API key stays on this page.
          </p>
        </div>
        <CopyButton value={prompt} label="Copy for agent" />
      </div>
      <div className="flex flex-wrap gap-1.5 border-b border-hairline px-3 py-2">
        {AGENT_APPS.map((app) => {
          const href = app.href(prompt);
          return (
            <Button
              key={app.id}
              type="button"
              size="xs"
              variant={app.id === "cursor" ? "default" : "outline"}
              aria-label={`Open ${app.label} with this prompt (opens in a new tab)`}
              onClick={() => openAgent(href)}
            >
              {app.label}
            </Button>
          );
        })}
      </div>
      <div className="relative bg-well/30">
        <pre
          className={cn(
            "whitespace-pre-wrap p-4 font-mono text-[12px] leading-6 text-foreground",
            expanded ? "max-h-80 overflow-y-auto" : "max-h-24 overflow-hidden",
          )}
        >
          {prompt}
        </pre>
        {!expanded ? (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[color-mix(in_srgb,var(--background)_88%,transparent)] to-transparent"
            aria-hidden="true"
          />
        ) : null}
      </div>
      <div className="border-t border-hairline px-3 py-1.5">
        <Button
          type="button"
          size="xs"
          variant="ghost"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "Show less" : "Show full prompt"}
        </Button>
      </div>
    </div>
  );
}
