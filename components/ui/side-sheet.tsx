"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

const SHEET_WIDTH = "sm:w-[min(100%,24rem)]";
const SHEET_WIDTH_WIDE = "sm:w-[min(100%,42rem)]";

export function SideSheet({
  label,
  onClose,
  children,
  layer = "base",
  captureEscape = true,
  wide = false,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  layer?: "base" | "nested";
  captureEscape?: boolean;
  wide?: boolean;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!captureEscape) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [captureEscape, onClose]);

  useEffect(() => {
    if (layer !== "base") {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [layer]);

  if (!ready) {
    return null;
  }

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 flex justify-end",
        layer === "base" ? "z-[100]" : "z-[110]",
      )}
    >
      <button
        type="button"
        className={cn(
          "absolute inset-0 animate-overlay-fade",
          layer === "base" ? "bg-black/45" : "bg-black/30",
        )}
        aria-label={layer === "base" ? "Close panel" : "Close nested panel"}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          "relative flex h-full w-full flex-col border-l border-hairline bg-background shadow-xl animate-sheet-slide",
          wide ? SHEET_WIDTH_WIDE : SHEET_WIDTH,
        )}
      >
        {children}
      </aside>
    </div>,
    document.body,
  );
}

export function SheetHeader({
  eyebrow,
  title,
  description,
  onClose,
  back,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  onClose: () => void;
  back?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-3.5">
      <div className="flex min-w-0 items-start gap-2">
        {back ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Back"
            className="mt-0.5"
            onClick={onClose}
          >
            <ArrowLeftIcon aria-hidden="true" />
          </Button>
        ) : null}
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {eyebrow}
          </p>
          <h2 className="mt-0.5 truncate text-base font-semibold text-foreground">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {back ? null : (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label="Close"
          onClick={onClose}
        >
          <XIcon aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

export function SheetFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-t border-hairline px-4 py-3">
      {children}
    </div>
  );
}

export function SheetBody({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
      {children}
    </div>
  );
}
