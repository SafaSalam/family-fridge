import { expect, it, vi } from 'vitest';
import { setRoundup } from '@/lib/family';
import { addJob } from '@/lib/jobs';
import { phoneTeller, pushKeys, reminderText, sendReminders, subscribe } from '@/lib/push';
import { sendNotification } from 'web-push';
import { household } from './helpers';

vi.mock('web-push', async (load) => ({ ...await load<typeof import('web-push')>(), sendNotification: vi.fn() }));
const yesterday = (db: Awaited<ReturnType<typeof household>>['db']) => db.query(`UPDATE families SET roundup_sent_at = now() - interval '1 day'`);

it('reminds people once a day, only where it is on and there is something to do', async () => {
  const { db, mum, dad } = await household();
  const tell = vi.fn(async () => {});
  expect(await sendReminders(db, tell)).toBe(0);
  await yesterday(db);
  await addJob(db, mum, { title: 'Tap', room: 'Kitchen', assigneeId: dad.id });
  await addJob(db, mum, { title: 'Bins', room: 'Kitchen', assigneeId: dad.id, dueDate: '2026-12-30' });
  expect(await sendReminders(db, tell)).toBe(1);
  expect(tell).toHaveBeenCalledWith(dad.id, { title: '2 jobs are waiting for you', body: 'Bins, Tap.', url: '/mine' });
  expect(await sendReminders(db, tell)).toBe(0); // already sent today
  await yesterday(db);
  expect(await sendReminders(db, tell)).toBe(1);
  await yesterday(db);
  await setRoundup(db, mum, false);
  expect(await sendReminders(db, tell)).toBe(0);
});
it('words the reminder', () => {
  expect(reminderText([], 0)).toBeNull();
  expect(reminderText([], 1)).toEqual({ title: '1 job needs someone', body: 'Can you take one?' });
  expect(reminderText(['A', 'B', 'C', 'D', 'E'], 2)).toEqual({ title: '5 jobs are waiting for you', body: 'A, B, C and 2 more. Also, 2 jobs need someone.' });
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
  expect(send.mock.calls[0][2]?.urgency).toBe('high');
  expect(send.mock.calls[0][2]?.vapidDetails).toMatchObject(await pushKeys(db));
  send.mockRejectedValue({ statusCode: 410 });
  await expect(subscribe(db, mum, { subscription, confirm: true })).rejects.toMatchObject({ status: 502 });
  await phoneTeller(db)(mum.id, { title: 'x', body: 'y', url: '/' });
  expect(send).toHaveBeenCalledTimes(2); // the phone was forgotten after the first failure
});
