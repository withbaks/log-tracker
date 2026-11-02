"use client";

import { useEffect, useState } from "react";
import { AgentPrompt } from "@/components/agent-prompt";
import { CopyButton } from "@/components/copy-button";
import { cn } from "cn";
import {
  SNIPPET_LANGUAGES,
  getSnippet,
  isSnippetLanguage,
  type SnippetLanguage,
} from "@/lib/snippet";

const STORAGE_KEY = "logtrail.snippetLanguage";

export function SetupSnippet({
  ingestUrl,
  apiKey,
}: {
  ingestUrl: string;
  apiKey?: string;
}) {
  const [language, setLanguage] = useState<SnippetLanguage>("javascript");
  const key = apiKey || "YOUR_API_KEY";
  const snippet = getSnippet(language, ingestUrl, key);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored && isSnippetLanguage(stored)) {
        setLanguage(stored);
      }
    } catch {
      return;
    }
  }, []);

  function selectLanguage(next: SnippetLanguage) {
    setLanguage(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      return;
    }
  }

  return (
    <div className="space-y-3">
      <div className="glass-panel overflow-hidden rounded-xl">
        <div className="flex items-start justify-between gap-3 border-b border-hairline bg-well/50 px-3 py-2">
          <div className="flex min-w-0 flex-wrap gap-1" role="tablist" aria-label="Setup language">
            {SNIPPET_LANGUAGES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={language === item.id}
                onClick={() => selectLanguage(item.id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium",
                  language === item.id
                    ? "bg-card text-foreground ring-1 ring-hairline"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <CopyButton value={snippet} label="Copy snippet" />
        </div>
        <pre className="overflow-x-auto bg-well/30 p-4 font-mono text-[12px] leading-6 text-foreground">
          {snippet}
        </pre>
      </div>
      <AgentPrompt ingestUrl={ingestUrl} />
    </div>
  );
}
