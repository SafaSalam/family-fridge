import type { Db } from './db';
import { Problem } from './check';
import type { Tell } from './jobs';
import type { Me } from './types';

export const pushKey = () => (process.env.VAPID_PRIVATE_KEY && process.env.VAPID_PUBLIC_KEY) || null;

/** Only real push services, so a made-up subscription cannot point our server somewhere else. */
const SERVICES = /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

export async function subscribe(db: Db, me: Me, input: Record<string, unknown>) {
  const sub = input.subscription as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | undefined;
  let url: URL | null = null;
  try { url = new URL(String(sub?.endpoint)); } catch { /* reported below */ }
  if (!url || url.protocol !== 'https:' || !SERVICES.test(url.hostname) || typeof sub?.keys?.p256dh !== 'string' || typeof sub.keys.auth !== 'string') {
    throw new Problem(400, 'This phone could not turn messages on.');
  }
  const clean = { endpoint: url.href, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } };
  await db.query(
    `INSERT INTO push_subscriptions (endpoint, member_id, subscription) VALUES ($1, $2, $3)
     ON CONFLICT (endpoint) DO UPDATE SET member_id = $2, subscription = $3`, [clean.endpoint, me.id, JSON.stringify(clean)]);
}
export async function unsubscribe(db: Db, endpoint: unknown) {
  await db.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [String(endpoint ?? '')]);
}

/** Sends to every phone the person has turned on. Never fails the action that caused it. */
export function phoneTeller(db: Db): Tell {
  return async (memberId, message) => {
    const publicKey = pushKey();
    if (!publicKey) return;
    try {
      const webpush = (await import('web-push')).default;
      const vapidDetails = { subject: process.env.VAPID_SUBJECT || 'https://github.com/SafaSalam/family-fridge', publicKey, privateKey: process.env.VAPID_PRIVATE_KEY! };
      const subs = await db.query<{ endpoint: string; subscription: Parameters<typeof webpush.sendNotification>[0] }>(
        'SELECT endpoint, subscription FROM push_subscriptions WHERE member_id = $1', [memberId]);
      await Promise.all(subs.map((s) => webpush.sendNotification(s.subscription, JSON.stringify(message), { vapidDetails, TTL: 86400, timeout: 5000 }).catch(async (error) => {
        // 404 and 410 mean the phone has turned messages off.
        if (error?.statusCode === 404 || error?.statusCode === 410) await unsubscribe(db, s.endpoint);
        else console.error('Push failed', error?.statusCode ?? error?.message);
      })));
    } catch (error) {
      console.error('Push failed', error);
    }
  };
}

export function roundupText(mine: number, free: number): string | null {
  const parts = [mine ? `${mine} for you` : '', free ? `${free} that ${free === 1 ? 'needs' : 'need'} someone` : ''].filter(Boolean);
  return parts.length ? `Still on the fridge: ${parts.join(', ')}.` : null;
}
export async function sendRoundup(db: Db, tell: Tell): Promise<number> {
  const rows = await db.query<{ id: string; mine: number; free: number }>(
    `SELECT m.id,
       (SELECT count(*)::int FROM jobs j WHERE j.assignee_id = m.id AND j.status <> 'done') AS mine,
       (SELECT count(*)::int FROM jobs j WHERE j.family_id = f.id AND j.assignee_id IS NULL AND j.status <> 'done') AS free
     FROM members m JOIN families f ON f.id = m.family_id WHERE f.roundup`);
  let sent = 0;
  for (const row of rows) {
    const body = roundupText(row.mine, row.free);
    if (!body) continue;
    await tell(row.id, { title: 'Sunday round-up', body, url: '/mine' });
    sent++;
  }
  return sent;
}
