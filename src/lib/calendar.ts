/** Month-grid maths for the date picker, on ISO dates in UTC. Pure, so it is unit-tested. */
import { addDays, nightsBetween } from "@/domain/tour";
import { MAX_NIGHTS } from "@/lib/search-params";

export const monthOf = (iso: string) => iso.slice(0, 7);

/** "2027-05" plus n months. */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Six Monday-first weeks. Always runs into the next month, so a start on the last of the month still has finish dates in view. */
export function monthGrid(month: string): string[] {
  const first = `${month}-01`;
  const offset = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - offset));
}

/** Can this day be picked? A start can't be in the past; a finish must be after the start, within the longest trip. */
export function canPick(day: string, step: "start" | "end", start: string, today: string): boolean {
  if (step === "start") return day >= today;
  return day > start && nightsBetween(start, day) <= MAX_NIGHTS;
}
