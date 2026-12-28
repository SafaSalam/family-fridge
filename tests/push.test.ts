import { expect, it, vi } from 'vitest';
import { setRoundup } from '@/lib/family';
import { addJob } from '@/lib/jobs';
import { roundupText, sendRoundup, subscribe } from '@/lib/push';
import { household } from './helpers';

it('sends the round-up only where it is on and there is something to do', async () => {
  const { db, mum, dad } = await household();
  const tell = vi.fn(async () => {});
  expect(await sendRoundup(db, tell)).toBe(0);
  await addJob(db, mum, { title: 'Tap', room: 'Kitchen', assigneeId: dad.id });
  expect(await sendRoundup(db, tell)).toBe(1);
  expect(tell).toHaveBeenCalledWith(dad.id, { title: 'Sunday round-up', body: 'Still on the fridge: 1 for you.', url: '/mine' });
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
