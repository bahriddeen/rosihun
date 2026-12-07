const pad = (n: number) => String(n).padStart(2, '0');

/** The phone's own date for a moment, as `YYYY-MM-DD` (streaks and the weekly goal count these days). */
export function localDay(ms: number): string {
  const date = new Date(ms);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The local date `days` after (or before, when negative) the given one. */
export function addDays(day: string, days: number): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return localDay(new Date(year, month - 1, date + days, 12).getTime());
}

/** The Monday of the week holding this moment, as a local date. */
export function mondayOf(ms: number): string {
  const weekday = (new Date(ms).getDay() + 6) % 7; // Monday = 0 … Sunday = 6
  return addDays(localDay(ms), -weekday);
}
