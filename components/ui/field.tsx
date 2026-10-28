import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";

export function Field({
  label,
  value,
  copy,
  mono = true,
}: {
  label: string;
  value: string;
  copy?: boolean;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
        {copy ? <CopyButton value={value} /> : null}
      </div>
      <p className={`break-all text-sm text-foreground ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}

export function SecretBlock({
  value,
  masked,
}: {
  value: string;
  masked?: boolean;
}) {
  return (
    <p className="break-all rounded-md bg-well px-3 py-2.5 font-mono text-sm text-foreground">
      {masked ? `${value.slice(0, 12)}${"•".repeat(14)}` : value}
    </p>
  );
}

export function Section({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-hairline py-7 first:border-t-0 first:pt-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-foreground">{title}</h2>
          {description ? (
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
