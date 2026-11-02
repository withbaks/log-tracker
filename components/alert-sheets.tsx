"use client";

import { useEffect, useId, useState } from "react";
import { ErrorBanner } from "@/components/error-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SheetBody,
  SheetFooter,
  SheetHeader,
  SideSheet,
} from "@/components/ui/side-sheet";
import { ALERT_CHANNELS, channelLabel } from "@/lib/alerts";
import type { AlertChannel } from "@/lib/types";

export type AlertDestinationInput = {
  kind: AlertChannel;
  url?: string;
  phoneNumberId?: string;
  accessToken?: string;
  recipient?: string;
};

export function AddAlertSheet({
  busy,
  error,
  nestedOpen,
  onClose,
  onSave,
}: {
  busy: boolean;
  error: string | null;
  nestedOpen?: boolean;
  onClose: () => void;
  onSave: (input: AlertDestinationInput) => Promise<boolean>;
}) {
  const kindId = useId();
  const urlId = useId();
  const phoneId = useId();
  const tokenId = useId();
  const recipientId = useId();
  const [kind, setKind] = useState<AlertChannel>("discord");
  const [url, setUrl] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [recipient, setRecipient] = useState("");

  const ready =
    kind === "whatsapp"
      ? Boolean(phoneNumberId.trim() && accessToken.trim() && recipient.trim())
      : Boolean(url.trim());

  async function submit() {
    if (!ready || busy) {
      return;
    }
    const ok = await onSave(
      kind === "whatsapp"
        ? {
            kind,
            phoneNumberId: phoneNumberId.trim(),
            accessToken: accessToken.trim(),
            recipient: recipient.trim(),
          }
        : { kind, url: url.trim() },
    );
    if (ok) {
      onClose();
    }
  }

  return (
    <SideSheet label="Add alert destination" onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Alerts"
        title="Ping a channel"
        description="When a rule fires, ProdTruth posts a short note here."
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="space-y-1.5">
          <label htmlFor={kindId} className="text-xs font-medium text-muted-foreground">
            Channel
          </label>
          <select
            id={kindId}
            value={kind}
            onChange={(event) => setKind(event.target.value as AlertChannel)}
            disabled={busy}
            className="h-10 w-full rounded-md border border-hairline-strong bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {ALERT_CHANNELS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {ALERT_CHANNELS.find((item) => item.id === kind)?.hint}
          </p>
        </div>
        {kind === "whatsapp" ? (
          <>
            <Field
              id={phoneId}
              label="Phone number ID"
              value={phoneNumberId}
              onChange={setPhoneNumberId}
              placeholder="123456789012345"
              disabled={busy}
              onSubmit={() => void submit()}
            />
            <Field
              id={tokenId}
              label="Access token"
              value={accessToken}
              onChange={setAccessToken}
              placeholder="EAAG..."
              disabled={busy}
              type="password"
              onSubmit={() => void submit()}
            />
            <Field
              id={recipientId}
              label="Recipient"
              value={recipient}
              onChange={setRecipient}
              placeholder="15551234567"
              disabled={busy}
              onSubmit={() => void submit()}
            />
          </>
        ) : (
          <div className="space-y-1.5">
            <label htmlFor={urlId} className="text-xs font-medium text-muted-foreground">
              Webhook URL
            </label>
            <Input
              id={urlId}
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder={
                kind === "discord"
                  ? "https://discord.com/api/webhooks/..."
                  : "https://hooks.slack.com/services/..."
              }
              disabled={busy}
              className="h-10 font-mono"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void submit();
                }
              }}
            />
          </div>
        )}
      </SheetBody>
      <SheetFooter>
        <Button size="sm" variant="outline" className="flex-1" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="sm"
          className="flex-1"
          disabled={busy || !ready}
          onClick={() => void submit()}
        >
          {busy ? "Saving..." : "Save"}
        </Button>
      </SheetFooter>
    </SideSheet>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  disabled,
  type = "text",
  onSubmit,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled: boolean;
  type?: string;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="h-10 font-mono"
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onSubmit();
          }
        }}
      />
    </div>
  );
}

export function AlertDestinationSheet({
  kind,
  urlPrefix,
  busy,
  error,
  nestedOpen,
  onClose,
  onTest,
  onRemove,
}: {
  kind: AlertChannel;
  urlPrefix: string;
  busy: boolean;
  error: string | null;
  nestedOpen: boolean;
  onClose: () => void;
  onTest: () => Promise<boolean>;
  onRemove: () => void;
}) {
  const [label, setLabel] = useState(kind);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setLabel(kind);
    setSent(false);
  }, [kind]);

  return (
    <SideSheet label={`${channelLabel(label)} alert`} onClose={onClose} captureEscape={!nestedOpen}>
      <SheetHeader
        eyebrow="Alerts"
        title={channelLabel(label)}
        description={
          label === "whatsapp"
            ? "The token is stored encrypted. Only this prefix is shown again."
            : "The full webhook URL is stored encrypted. Only this prefix is shown again."
        }
        onClose={onClose}
      />
      <SheetBody>
        {error ? <ErrorBanner message={error} /> : null}
        {sent && !error ? (
          <p className="text-sm text-foreground">Sent a test ping.</p>
        ) : null}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Destination</p>
          <p className="font-mono text-sm text-foreground">{urlPrefix}</p>
        </div>
      </SheetBody>
      <SheetFooter>
        <div className="flex w-full flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              setSent(false);
              void onTest().then((ok) => {
                if (ok) {
                  setSent(true);
                }
              });
            }}
          >
            {busy ? "Sending..." : "Send test"}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="ml-auto"
            disabled={busy}
            onClick={onRemove}
          >
            Remove
          </Button>
        </div>
      </SheetFooter>
    </SideSheet>
  );
}
