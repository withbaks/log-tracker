export type AgentApp = {
  id: string;
  label: string;
  href: (prompt: string) => string;
};

function withQuery(base: string, key: string, value: string) {
  const encoded = encodeURIComponent(value);
  const joiner = base.includes("?") ? "&" : "?";
  return `${base}${joiner}${key}=${encoded}`;
}

export const AGENT_APPS: AgentApp[] = [
  {
    id: "cursor",
    label: "Cursor",
    href: (prompt) => withQuery("https://cursor.com/link/prompt", "text", prompt),
  },
  {
    id: "claude",
    label: "Claude",
    href: (prompt) => withQuery("https://claude.ai/new", "q", prompt),
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    href: (prompt) => withQuery("https://chatgpt.com/", "q", prompt),
  },
  {
    id: "copilot",
    label: "Copilot",
    href: (prompt) => withQuery("https://github.com/copilot", "prompt", prompt),
  },
  {
    id: "gemini",
    label: "Gemini",
    href: (prompt) =>
      withQuery("https://aistudio.google.com/prompts/new_chat", "prompt", prompt),
  },
];

export function getAgentPrompt(ingestUrl: string): string {
  const url = ingestUrl.trim() || "YOUR_INGEST_URL";

  return `Add ProdTruth log ingest to this app.

ProdTruth is a small HTTP log inbox, not Sentry or PostHog. Send structured JSON logs to our hosted API. Do not add a vendor SDK. Do not await ingest on the user request path. If ProdTruth is down, this app must still work.

Contract
- POST ${url}
- Headers: Authorization: Bearer $PRODTRUTH_API_KEY, Content-Type: application/json
- X-Api-Key is also accepted
- Body: one object, an array of objects, or { "logs": [ ... ] }
- Required: message (non-empty string, max 8192 chars)
- Optional: level (debug|info|warn|error|fatal, default info), service (string, default app, max 128), timestamp (ISO-8601 or Unix), metadata (JSON object, max 32KB)
- Max 100 events per request, 256KB body
- Success looks like { "accepted": N }

How to implement
1. Read ingest URL and API key from env (PRODTRUTH_INGEST_URL, PRODTRUTH_API_KEY). Suggested URL: ${url}. Never hardcode the key. Skip sending when either is missing.
2. Add a tiny helper that POSTs JSON with a short timeout (1-2s). Fire-and-forget: do not await it in request handlers. Catch errors and log locally; never throw to the caller.
3. Send the full stream, success and failure. Log healthy requests and jobs as info (or debug), warnings as warn, and failures as error or fatal. Do not send only crashes. Operators need volume, not just problems.
4. Include service name, route/method if you have them, and a small metadata object. Useful keys: durationMs, statusCode, route, cpu (0-100), rssMb, event (auth.fail, rate_limited, cors.reject). No secrets, tokens, cookies, passwords, or raw request bodies.
5. Map this app's log levels onto debug|info|warn|error|fatal.
6. Keep it off the hot path. Prefer queueMicrotask / setImmediate / process.nextTick / a background queue over awaiting fetch.

Do not add new product UI. Do not change auth. Do not install extra analytics packages. Match this repo's language and existing env style.`;
}
