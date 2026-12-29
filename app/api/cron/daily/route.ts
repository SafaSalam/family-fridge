import { timingSafeEqual } from 'node:crypto';
import { Problem } from '@/lib/check';
import { phoneTeller, sendRoundup } from '@/lib/push';
import { open } from '@/lib/route';

function matches(given: string, wanted: string) {
  const [a, b] = [Buffer.from(given), Buffer.from(wanted)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Called every Sunday by the schedule in vercel.json. CRON_SECRET is optional: without it anyone
 * can call this, but it only works on Sundays (UTC) and reaches each family once.
 */
export const GET = open(async ({ db, request }) => {
  const secret = process.env.CRON_SECRET;
  if (secret ? !matches(request.headers.get('authorization') ?? '', `Bearer ${secret}`) : new Date().getUTCDay() !== 0) throw new Problem(401, 'Not now.');
  return { sent: await sendRoundup(db, phoneTeller(db)) };
});
