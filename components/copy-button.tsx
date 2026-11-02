"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyButton({
  value,
  label = "Copy",
  className,
  icon = false,
}: {
  value: string;
  label?: string;
  className?: string;
  icon?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size={icon ? "icon-xs" : "xs"}
      onClick={() => void onCopy()}
      className={className}
      aria-label={copied ? "Copied" : label}
    >
      {icon ? (
        copied ? (
          <CheckIcon aria-hidden="true" />
        ) : (
          <CopyIcon aria-hidden="true" />
        )
      ) : copied ? (
        "Copied"
      ) : (
        label
      )}
    </Button>
  );
}
