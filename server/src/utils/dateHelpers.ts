import { DateTime } from "luxon";

// Given a user's IANA timezone, return today's date as "YYYY-MM-DD" in THEIR local time
export function getLocalDateString(timezone: string, date: Date = new Date()): string {
  return DateTime.fromJSDate(date, { zone: "utc" }).setZone(timezone).toFormat("yyyy-LL-dd");
}

// Difference in days between two "YYYY-MM-DD" strings (calendar days, not 24h blocks)
export function daysBetween(dateA: string, dateB: string): number {
  const a = DateTime.fromFormat(dateA, "yyyy-LL-dd");
  const b = DateTime.fromFormat(dateB, "yyyy-LL-dd");
  return Math.round(b.diff(a, "days").days);
}

export function subtractDays(dateStr: string, days: number): string {
  return DateTime.fromFormat(dateStr, "yyyy-LL-dd").minus({ days }).toFormat("yyyy-LL-dd");
}