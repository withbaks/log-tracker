"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { curlSnippet, fetchSnippet } from "@/lib/snippet";

type SnippetTab = "node" | "curl";

export function SetupSnippet({
  ingestUrl,
  apiKey,
}: {
  ingestUrl: string;
  apiKey?: string;
}) {
  const [tab, setTab] = useState<SnippetTab>("node");
  const key = apiKey || "YOUR_API_KEY";
  const snippet = tab === "node" ? fetchSnippet(ingestUrl, key) : curlSnippet(ingestUrl, key);

  return (
    <div className="overflow-hidden rounded-xl border border-stone-800 bg-stone-950">
      <div className="flex items-center justify-between gap-3 border-b border-stone-800 px-3 py-2">
        <div className="flex gap-1">
          <TabButton active={tab === "node"} onClick={() => setTab("node")}>
            Node
          </TabButton>
          <TabButton active={tab === "curl"} onClick={() => setTab("curl")}>
            curl
          </TabButton>
        </div>
        <CopyButton value={snippet} label="Copy snippet" />
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-6 text-lime-100/90">
        {snippet}
      </pre>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
        active
          ? "bg-stone-800 text-stone-50"
          : "text-stone-400 hover:bg-stone-900 hover:text-stone-200"
      }`}
    >
      {children}
    </button>
  );
}
