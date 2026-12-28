import { timingSafeEqual } from 'node:crypto';
import { Problem } from '@/lib/check';
import { phoneTeller, sendRoundup } from '@/lib/push';
import { open } from '@/lib/route';

/** Called every Sunday by the schedule in vercel.json, which sends CRON_SECRET. */
export const GET = open(async ({ db, request }) => {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  const wanted = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== wanted.length || !timingSafeEqual(given, wanted)) throw new Problem(401, 'Not allowed.');
  return { sent: await sendRoundup(db, phoneTeller(db)) };
});
