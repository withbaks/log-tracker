# ProdTruth

The simple open-source companion for prod. Point a project at your API, watch health and logs, probe a saved URL, and get a ping when something is not okay.

The HTTP API lives in the sibling `log-tracker-api` repo (NestJS). This app is the Next.js UI.

## Stack

**Next.js App Router + Tailwind CSS.** Both projects are empty, so this pairing keeps the product small:

- NestJS owns ingest, API keys, and log storage
- Next.js owns onboarding, the live dashboard, and settings
- TypeScript on both sides, no extra UI kit

## Run locally

In `log-tracker-api`:

```bash
cp .env.example .env
npm install
npx prisma migrate dev
npm run start:dev
```

In this repo:

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The API should be on [http://localhost:3001](http://localhost:3001).

## What you can do

1. Create a team and copy the access key
2. Add one or more projects. Each project gets its own ingest URL and API key
3. Paste a JavaScript, Python, Go, Java, C#, PHP, Ruby, or curl snippet into an app or server
4. View logs in reverse chronological order
5. Search messages and filter by severity, service, and time range
6. Open a log to inspect metadata
7. See ingest health, error bursts, p95 latency, and CPU/memory when you send them
8. Add a Discord, Slack, or WhatsApp destination so ProdTruth can ping you when ingest goes quiet, errors burst, latency climbs, or auth failures spike
9. Save an API check under the project. ProdTruth calls that URL on a schedule, writes a log, and can pressure-test or scan CORS, rate-limit, TLS, and security headers on the same address
10. Rotate the team access key or a project ingest key from Settings

Optional metadata keys (also accepted at the top level of a log): `durationMs`, `statusCode`, `route`, `cpu` (0-100), `rssMb` or `memoryMb`, and `event` (`auth.fail`, `rate_limited`, `cors.reject`, `scan.probe`). Health, suggestions, and alerts use these when present. If you log `userAgent`, ProdTruth can flag scanner-like names from your own traffic.

Checks, pressure runs, and deploy scans only hit URLs you saved. They are not a k6 clone or a pentest.

The full keys are shown after create and after rotate. The server only stores a hash, so a key that was never saved in this browser cannot be recovered. Rotate it to get a new one. Webhook URLs and WhatsApp tokens are stored encrypted. Only a prefix is shown again.
