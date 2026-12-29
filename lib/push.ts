import type { Db } from './db';
import { Problem } from './check';
import type { Tell } from './jobs';
import type { Me } from './types';

interface Keys { publicKey: string; privateKey: string }
export interface Message { title: string; body: string; url: string }
type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };
const known = new WeakMap<Db, Keys>();

/** The keys that prove messages come from us. Made on first use and kept, because changing them silences every phone. */
export async function pushKeys(db: Db): Promise<Keys> {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = process.env;
  if (publicKey && privateKey) return { publicKey, privateKey };
  const cached = known.get(db);
  if (cached) return cached;
  const read = () => db.query<{ value: Keys }>(`SELECT value FROM settings WHERE key = 'push'`);
  let [row] = await read();
  if (!row) {
    const webpush = await import('web-push');
    // Two servers starting together must agree, so the first one saved wins.
    await db.query(`INSERT INTO settings (key, value) VALUES ('push', $1) ON CONFLICT (key) DO NOTHING`, [JSON.stringify(webpush.generateVAPIDKeys())]);
    [row] = await read();
  }
  known.set(db, row.value);
  return row.value;
}

/** Only real push services, so a made-up subscription cannot point our server somewhere else. */
const SERVICES = /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|google\.com|push\.apple\.com|notify\.windows\.com)$/;

/** Saves this phone. With confirm, sends it a first message so the person sees that it works. */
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
  if (input.confirm === true && !await deliver(db, [clean], { title: 'Messages are on', body: `${me.name}, this is how the fridge will reach you.`, url: '/' })) {
    throw new Problem(502, 'The test message could not be sent. Switch messages off and on again.');
  }
}
export async function unsubscribe(db: Db, endpoint: unknown) {
  await db.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [String(endpoint ?? '')]);
}

/** Says how many phones were reached. Never throws, so an unreachable phone does not undo the change that caused the message. */
async function deliver(db: Db, subs: Subscription[], message: Message): Promise<number> {
  if (!subs.length) return 0;
  try {
    const webpush = await import('web-push');
    const vapidDetails = { subject: process.env.VAPID_SUBJECT || 'https://github.com/SafaSalam/family-fridge', ...await pushKeys(db) };
    // High urgency, because a sleeping phone holds back anything less until it is next picked up.
    const sent = await Promise.all(subs.map((s) => webpush.sendNotification(s, JSON.stringify(message), { vapidDetails, TTL: 86400, timeout: 5000, urgency: 'high' }).then(() => true, async (error) => {
      // 404 and 410 mean the phone has turned messages off.
      if (error?.statusCode === 404 || error?.statusCode === 410) await unsubscribe(db, s.endpoint);
      else console.error('Push failed', error?.statusCode ?? error?.message);
      return false;
    })));
    return sent.filter(Boolean).length;
  } catch (error) {
    console.error('Push failed', error);
    return 0;
  }
}
/** Sends to every phone the person has turned on. */
export function phoneTeller(db: Db): Tell {
  return async (memberId, message) => {
    const rows = await db.query<{ subscription: Subscription }>('SELECT subscription FROM push_subscriptions WHERE member_id = $1', [memberId]);
    await deliver(db, rows.map((r) => r.subscription), message);
  };
}

/** What the daily reminder says, or null when there is nothing to do. */
export function reminderText(mine: string[], free: number): Pick<Message, 'title' | 'body'> | null {
  const needs = `${free} ${free === 1 ? 'job needs' : 'jobs need'} someone`;
  if (!mine.length) return free ? { title: needs, body: 'Can you take one?' } : null;
  const shown = mine.slice(0, 3).join(', ') + (mine.length > 3 ? ` and ${mine.length - 3} more` : '');
  return { title: `${mine.length} ${mine.length === 1 ? 'job is' : 'jobs are'} waiting for you`, body: free ? `${shown}. Also, ${needs}.` : `${shown}.` };
}
/** Goes to each family at most once per UTC day, so asking twice is harmless. */
export async function sendReminders(db: Db, tell: Tell): Promise<number> {
  const families = await db.query<{ id: string }>(
    `UPDATE families SET roundup_sent_at = now()
     WHERE roundup AND (roundup_sent_at IS NULL OR (roundup_sent_at AT TIME ZONE 'UTC')::date < (now() AT TIME ZONE 'UTC')::date) RETURNING id`);
  const rows = await db.query<{ id: string; mine: string[]; free: number }>(
    `SELECT m.id,
       ARRAY(SELECT j.title FROM jobs j WHERE j.assignee_id = m.id AND j.status <> 'done' ORDER BY j.due_date NULLS LAST, j.created_at) AS mine,
       (SELECT count(*)::int FROM jobs j WHERE j.family_id = m.family_id AND j.assignee_id IS NULL AND j.status <> 'done') AS free
     FROM members m WHERE m.family_id = ANY($1::uuid[])`, [families.map((f) => f.id)]);
  const messages = rows.flatMap((row) => {
    const text = reminderText(row.mine, row.free);
    return text ? [tell(row.id, { ...text, url: '/mine' })] : [];
  });
  await Promise.all(messages);
  return messages.length;
}
