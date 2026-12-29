import { timingSafeEqual } from 'node:crypto';
import { Problem } from '@/lib/check';
import { phoneTeller, sendReminders } from '@/lib/push';
import { open } from '@/lib/route';
import vercel from '@/vercel.json';

/** The UTC hour in vercel.json, so nobody can set the reminder off early. */
const HOUR = Number(vercel.crons[0].schedule.split(' ')[1]);

function matches(given: string, wanted: string) {
  const [a, b] = [Buffer.from(given), Buffer.from(wanted)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Called every day by the schedule in vercel.json. CRON_SECRET is optional: without it anyone
 * can call this, but it only works from that hour on (UTC) and reaches each family once a day.
 */
export const GET = open(async ({ db, request }) => {
  const secret = process.env.CRON_SECRET;
  if (secret ? !matches(request.headers.get('authorization') ?? '', `Bearer ${secret}`) : new Date().getUTCHours() < HOUR) throw new Problem(401, 'Not now.');
  return { sent: await sendReminders(db, phoneTeller(db)) };
});
