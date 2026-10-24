export function fetchSnippet(ingestUrl: string, apiKey = "YOUR_API_KEY"): string {
  return `await fetch("${ingestUrl}", {
  method: "POST",
  headers: {
    Authorization: "Bearer ${apiKey}",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    level: "info",
    message: "hello from my app",
    service: "api",
  }),
});`;
}

export function curlSnippet(ingestUrl: string, apiKey = "YOUR_API_KEY"): string {
  return `curl -X POST "${ingestUrl}" \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"level":"info","message":"hello from my app","service":"api"}'`;
}
