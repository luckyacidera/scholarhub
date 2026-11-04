import type { Scholarship } from "../features/scholarships/types";
import { remainingDeadlineDays } from "./deadline";
/** Upcoming dates first, then unknown dates, then closed intakes. */
export function compareScholarshipDeadlines(a: Pick<Scholarship, "deadlineAt" | "name">, b: Pick<Scholarship, "deadlineAt" | "name">, now = new Date()): number {
  const rank = (date: string | null) => !date || Number.isNaN(Date.parse(date)) ? 1 : remainingDeadlineDays(date, now) < 0 ? 2 : 0;
  const difference = rank(a.deadlineAt) - rank(b.deadlineAt);
  if (difference) return difference;
  if (rank(a.deadlineAt) === 2) return Date.parse(b.deadlineAt!) - Date.parse(a.deadlineAt!) || a.name.localeCompare(b.name);
  return (a.deadlineAt && b.deadlineAt ? Date.parse(a.deadlineAt) - Date.parse(b.deadlineAt) : 0) || a.name.localeCompare(b.name);
}
