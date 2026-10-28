# ProdTruth

A simple log tracking dashboard for developers. Create a team, add projects, copy a short setup snippet, and watch JSON logs arrive.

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
7. See whether logs are arriving and when the latest one was received
8. Rotate the team access key or a project ingest key from Settings

The full keys are shown after create and after rotate. The server only stores a hash, so a key that was never saved in this browser cannot be recovered. Rotate it to get a new one.
