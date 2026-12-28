import { describe, expect, it } from 'vitest';
import { isDay, nextDue, paper, waitLabel, weekendOf } from '@/lib/dates';

const now = new Date(2026, 11, 28, 12);
const ago = (days: number) => new Date(2026, 11, 28 - days, 9).toISOString();

describe('dates', () => {
  it('rejects days that do not exist', () => {
    expect(isDay('2026-02-30')).toBe(false);
    expect(isDay('2026-02-28')).toBe(true);
  });
  it('finds the coming Sunday', () => {
    expect(weekendOf('2026-12-28')).toBe('2027-01-03');
    expect(weekendOf('2027-01-03')).toBe('2027-01-03');
  });
  it('moves weekly jobs past today and keeps the weekday', () => {
    expect(nextDue('2026-12-01', 'week', '2026-12-28')).toBe('2026-12-29');
  });
  it('keeps monthly jobs inside short months without drifting', () => {
    expect(nextDue('2027-01-31', 'month', '2027-01-31')).toBe('2027-02-28');
    expect(nextDue('2027-01-31', 'month', '2027-03-01')).toBe('2027-03-31');
  });
  it('says how long a job has waited or when it is due', () => {
    expect(waitLabel({ createdAt: ago(9), dueDate: null }, now)).toBe('Waiting 9 days');
    expect(waitLabel({ createdAt: ago(0), dueDate: null }, now)).toBe('Added today');
    expect(waitLabel({ createdAt: ago(9), dueDate: '2026-12-29' }, now)).toBe('Due tomorrow');
    expect(waitLabel({ createdAt: ago(9), dueDate: '2026-12-26' }, now)).toBe('2 days late');
    expect(waitLabel({ createdAt: ago(9), dueDate: '2027-01-01' }, now)).toBe('Due Friday');
  });
  it('yellows old notes', () => {
    expect(paper(ago(1), now)).toBe('#FFFFFF');
    expect(paper(ago(16), now)).toBe('#FFD866');
  });
});
