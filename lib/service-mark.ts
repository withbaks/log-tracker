const PALETTES = [
  "bg-brand-soft text-brand",
  "bg-status-good text-status-good-fg",
  "bg-status-warn text-status-warn-fg",
  "bg-warm text-warm-foreground",
  "bg-highlight text-highlight-foreground",
  "bg-well text-well-foreground",
  "bg-secondary text-muted-foreground",
  "bg-status-serious text-status-serious-fg",
];

export function serviceMarkClass(service: string): string {
  let hash = 0;
  for (const char of service) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return PALETTES[hash % PALETTES.length] ?? PALETTES[0];
}

export function serviceInitial(service: string): string {
  const trimmed = service.trim();
  return (trimmed[0] ?? "?").toUpperCase();
}
