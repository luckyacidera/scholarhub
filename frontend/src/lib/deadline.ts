// Compare calendar days in the display time zone, not raw elapsed hours.
// A 23:00 UTC timestamp may already be the next day in the Philippines.
const manilaParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit",
});
function manilaDateOrdinal(date: Date): number {
  const parts = manilaParts.formatToParts(date);
  const get = (type: string) => Number(parts.find(part => part.type === type)?.value ?? 0);
  return Date.UTC(get("year"), get("month") - 1, get("day")) / 86_400_000;
}
export function remainingDeadlineDays(iso: string, now = new Date()): number {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return Number.NaN;
  return manilaDateOrdinal(date) - manilaDateOrdinal(now);
}
export type DeadlineState = "unknown" | "closed" | "urgent" | "soon" | "open";
export function deadlineState(iso: string | null, now = new Date()): DeadlineState {
  if (!iso) return "unknown";
  const days = remainingDeadlineDays(iso, now);
  if (Number.isNaN(days)) return "unknown";
  if (days < 0) return "closed";
  if (days <= 5) return "urgent";
  if (days <= 13) return "soon";
  return "open";
}
export function deadlineCopy(iso: string | null, now = new Date()): string {
  const state = deadlineState(iso, now);
  if (state === "unknown" || !iso) return "Deadline not confirmed";
  const days = remainingDeadlineDays(iso, now);
  if (state === "closed") return "Closed";
  if (days === 0) return "Closes today";
  if (days === 1) return "Closes in 1 day";
  return `Closes in ${days} days`;
}
