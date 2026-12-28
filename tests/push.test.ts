import { expect, it, vi } from 'vitest';
import { setRoundup } from '@/lib/family';
import { addJob } from '@/lib/jobs';
import { phoneTeller, pushKeys, roundupText, sendRoundup, subscribe } from '@/lib/push';
import { sendNotification } from 'web-push';
import { household } from './helpers';

vi.mock('web-push', async (load) => ({ ...await load<typeof import('web-push')>(), sendNotification: vi.fn() }));
const again = (db: Awaited<ReturnType<typeof household>>['db']) => db.query('UPDATE families SET roundup_sent_at = NULL');

it('sends the round-up only where it is on and there is something to do', async () => {
  const { db, mum, dad } = await household();
  const tell = vi.fn(async () => {});
  expect(await sendRoundup(db, tell)).toBe(0);
  await again(db);
  await addJob(db, mum, { title: 'Tap', room: 'Kitchen', assigneeId: dad.id });
  expect(await sendRoundup(db, tell)).toBe(1);
  expect(tell).toHaveBeenCalledWith(dad.id, { title: 'Sunday round-up', body: 'Still on the fridge: 1 for you.', url: '/mine' });
  expect(await sendRoundup(db, tell)).toBe(0); // already sent this week
  await again(db);
  await setRoundup(db, mum, false);
  expect(await sendRoundup(db, tell)).toBe(0);
  expect(roundupText(2, 1)).toBe('Still on the fridge: 2 for you, 1 that needs someone.');
});
it('accepts only real push services', async () => {
  const { db, mum } = await household();
  const keys = { p256dh: 'a', auth: 'b' };
  await subscribe(db, mum, { subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys } });
  for (const endpoint of ['https://localhost/x', 'http://fcm.googleapis.com/x', 'https://evilgoogleapis.com/x', 'nonsense']) {
    await expect(subscribe(db, mum, { subscription: { endpoint, keys } })).rejects.toMatchObject({ status: 400 });
  }
});
it('makes one set of keys and keeps it', async () => {
  const { db } = await household();
  const fresh = { query: db.query }; // a second server on the same database
  const [a, b] = await Promise.all([pushKeys(db), pushKeys(fresh)]);
  expect(a).toEqual(b);
  expect(a.publicKey).toHaveLength(87);
});
it('confirms a new phone, reaches it, and forgets it once it is gone', async () => {
  const { db, mum } = await household();
  const send = vi.mocked(sendNotification).mockResolvedValue({} as never);
  const subscription = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: 'a', auth: 'b' } };
  await subscribe(db, mum, { subscription });
  expect(send).not.toHaveBeenCalled();
  await subscribe(db, mum, { subscription, confirm: true });
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][2]?.vapidDetails).toMatchObject(await pushKeys(db));
  send.mockRejectedValue({ statusCode: 410 });
  await phoneTeller(db)(mum.id, { title: 'x', body: 'y', url: '/' });
  await phoneTeller(db)(mum.id, { title: 'x', body: 'y', url: '/' });
  expect(send).toHaveBeenCalledTimes(2);
});
