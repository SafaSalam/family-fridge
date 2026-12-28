import type { Repeat } from './types';

const DAY = 86_400_000;
const at = (day: string) => new Date(`${day}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

export function isDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(at(value).getTime()) && iso(at(value)) === value;
}
/** The calendar day where this device is, as YYYY-MM-DD. */
export function localDay(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const addDays = (day: string, n: number) => iso(new Date(at(day).getTime() + n * DAY));
export const daysBetween = (from: string, to: string) => Math.round((at(to).getTime() - at(from).getTime()) / DAY);
/** The coming Sunday, or today when it is Sunday. */
export const weekendOf = (day: string) => addDays(day, (7 - at(day).getUTCDay()) % 7);

/** The next date after today for a repeating job, keeping its weekday or day of the month. */
export function nextDue(due: string | null, repeat: Exclude<Repeat, 'none'>, today: string): string {
  const start = due ?? today;
  for (let n = 1; ; n++) {
    let next: string;
    if (repeat === 'week') next = addDays(start, 7 * n);
    else {
      const d = at(start);
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
      next = iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last))));
    }
    if (next > today) return next;
  }
}

/** "Waiting 9 days", "Due tomorrow", "3 days late" */
export function waitLabel(job: { createdAt: string; dueDate: string | null }, now = new Date()): string {
  const today = localDay(now);
  if (job.dueDate) {
    const left = daysBetween(today, job.dueDate);
    if (left < 0) return left === -1 ? '1 day late' : `${-left} days late`;
    if (left === 0) return 'Due today';
    if (left === 1) return 'Due tomorrow';
    const format: Intl.DateTimeFormatOptions = left < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'short' };
    return `Due ${new Intl.DateTimeFormat('en-GB', { ...format, timeZone: 'UTC' }).format(at(job.dueDate))}`;
  }
  const age = daysBetween(localDay(new Date(job.createdAt)), today);
  if (age <= 0) return 'Added today';
  return age === 1 ? 'Waiting 1 day' : `Waiting ${age} days`;
}
export function agoLabel(when: string, now = new Date()): string {
  const days = daysBetween(localDay(new Date(when)), localDay(now));
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
}
/** Notes yellow as they age. */
export function paper(createdAt: string, now = new Date()): string {
  const age = daysBetween(localDay(new Date(createdAt)), localDay(now));
  return age >= 15 ? '#FFD866' : age >= 11 ? '#FFE38A' : age >= 8 ? '#FFEBA6' : age >= 5 ? '#FFF6D6' : '#FFFFFF';
}
