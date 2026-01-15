export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleString();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function parseDeadline(text: string): Date | null {
  const patterns = [
    /até (\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/i,
    /by (\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/i,
    /until (\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/i,
    /prazo[:\s]+(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/i,
    /deadline[:\s]+(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const day = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      const year = match[3]
        ? parseInt(match[3].length === 2 ? `20${match[3]}` : match[3], 10)
        : new Date().getFullYear();

      const date = new Date(year, month, day);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
  }

  const relativePatterns = [
    { pattern: /amanh[aã]/i, days: 1 },
    { pattern: /tomorrow/i, days: 1 },
    { pattern: /próxima semana/i, days: 7 },
    { pattern: /next week/i, days: 7 },
    { pattern: /em (\d+) dias?/i, days: null },
    { pattern: /in (\d+) days?/i, days: null },
  ];

  for (const { pattern, days } of relativePatterns) {
    const match = text.match(pattern);
    if (match) {
      const daysToAdd = days ?? parseInt(match[1], 10);
      const date = new Date();
      date.setDate(date.getDate() + daysToAdd);
      return date;
    }
  }

  return null;
}
