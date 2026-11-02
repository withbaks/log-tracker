export const SNIPPET_LANGUAGES = [
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python" },
  { id: "go", label: "Go" },
  { id: "java", label: "Java" },
  { id: "csharp", label: "C#" },
  { id: "php", label: "PHP" },
  { id: "ruby", label: "Ruby" },
  { id: "curl", label: "curl" },
] as const;

export type SnippetLanguage = (typeof SNIPPET_LANGUAGES)[number]["id"];

const BODY_ONE_LINE =
  '{"level":"info","message":"hello from my app","service":"api","metadata":{"durationMs":42,"statusCode":200,"route":"/health"}}';

export function isSnippetLanguage(value: string): value is SnippetLanguage {
  return SNIPPET_LANGUAGES.some((language) => language.id === value);
}

export function getSnippet(
  language: SnippetLanguage,
  ingestUrl: string,
  apiKey = "YOUR_API_KEY",
): string {
  const url = escapeQuotes(ingestUrl);
  const key = escapeQuotes(apiKey);

  switch (language) {
    case "javascript":
      return `await fetch("${url}", {
  method: "POST",
  headers: {
    Authorization: "Bearer ${key}",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    level: "info",
    message: "hello from my app",
    service: "api",
    metadata: {
      durationMs: 42,
      statusCode: 200,
      route: "/health",
    },
  }),
});`;
    case "python":
      return `import json
import urllib.request

request = urllib.request.Request(
    "${url}",
    data=json.dumps({
        "level": "info",
        "message": "hello from my app",
        "service": "api",
        "metadata": {
            "durationMs": 42,
            "statusCode": 200,
            "route": "/health",
        },
    }).encode(),
    headers={
        "Authorization": "Bearer ${key}",
        "Content-Type": "application/json",
    },
    method="POST",
)
urllib.request.urlopen(request)`;
    case "go":
      return `body := strings.NewReader(\`${BODY_ONE_LINE}\`)
req, err := http.NewRequest(http.MethodPost, "${url}", body)
if err != nil {
    return err
}
req.Header.Set("Authorization", "Bearer ${key}")
req.Header.Set("Content-Type", "application/json")
_, err = http.DefaultClient.Do(req)`;
    case "java":
      return `HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("${url}"))
    .header("Authorization", "Bearer ${key}")
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString("${BODY_ONE_LINE}"))
    .build();
HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.discarding());`;
    case "csharp":
      return `using var client = new HttpClient();
using var content = new StringContent(
    """${BODY_ONE_LINE}""",
    Encoding.UTF8,
    "application/json");
using var request = new HttpRequestMessage(HttpMethod.Post, "${url}");
request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", "${key}");
request.Content = content;
await client.SendAsync(request);`;
    case "php":
      return `$payload = json_encode([
    "level" => "info",
    "message" => "hello from my app",
    "service" => "api",
    "metadata" => [
        "durationMs" => 42,
        "statusCode" => 200,
        "route" => "/health",
    ],
]);
$ch = curl_init("${url}");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
        "Authorization: Bearer ${key}",
        "Content-Type: application/json",
    ],
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_RETURNTRANSFER => true,
]);
curl_exec($ch);
curl_close($ch);`;
    case "ruby":
      return `require "json"
require "net/http"

uri = URI("${url}")
request = Net::HTTP::Post.new(uri)
request["Authorization"] = "Bearer ${key}"
request["Content-Type"] = "application/json"
request.body = {
  level: "info",
  message: "hello from my app",
  service: "api",
  metadata: {
    durationMs: 42,
    statusCode: 200,
    route: "/health",
  },
}.to_json
Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https") do |http|
  http.request(request)
end`;
    case "curl":
      return `curl -X POST "${url}" \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -d '${BODY_ONE_LINE}'`;
  }
}

function escapeQuotes(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
