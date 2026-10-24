"use client";

import { useState } from "react";

type CopyButtonProps = {
  value: string;
  label?: string;
  className?: string;
};

export function CopyButton({ value, label = "Copy", className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={() => void onCopy()}
      className={
        className ??
        "rounded-md bg-lime-300 px-3 py-1.5 text-xs font-semibold text-stone-950 transition hover:bg-lime-200"
      }
    >
      {copied ? "Copied" : label}
    </button>
  );
}
