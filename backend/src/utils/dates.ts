export function addHours(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

export function addDays(days: number) {
  return addHours(days * 24);
}

// "2026-12-15" -> Date at midnight UTC. Used for the Postgres DATE columns.
export function toDateOnly(dateString: string) {
  return new Date(`${dateString}T00:00:00.000Z`);
}

// Date -> "15 Dec 2026"
export function prettyDate(date: Date) {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
