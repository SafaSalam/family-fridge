import { expect, it } from 'vitest';
import { canStart, joinFamily, lookUpInvite, newInvite, removeMember, startFamily, whoIs } from '@/lib/family';
import { addJob, getHistory, getJob, setStatus } from '@/lib/jobs';
import { household, stranger } from './helpers';

it('lets only the first family start a fridge', async () => {
  const { db } = await household();
  expect(await canStart(db)).toBe(false);
  await expect(startFamily(db, { familyName: 'X', name: 'Y', magnet: 'lemon' })).rejects.toMatchObject({ status: 403 });
});
it('stops the old invite link, and keeps phones signed in unless asked', async () => {
  const { db, mum, dad, code } = await household();
  const mine = await joinFamily(db, { code, memberId: mum.id });
  const other = await joinFamily(db, { code, memberId: dad.id });
  const neighbour = await stranger(db);
  await newInvite(db, mum);
  await expect(lookUpInvite(db, code)).rejects.toMatchObject({ status: 404 });
  expect(await whoIs(db, other)).not.toBeNull();
  await newInvite(db, mum, { token: mine, endpoint: undefined });
  expect(await whoIs(db, mine)).not.toBeNull();
  expect(await whoIs(db, other)).toBeNull();
  const [{ count }] = await db.query<{ count: number }>('SELECT count(*)::int AS count FROM sessions WHERE member_id = $1', [neighbour.id]);
  expect(count).toBe(1);
});
it('removes a person, frees their jobs and changes the link', async () => {
  const { db, mum, dad, code } = await household();
  const token = await joinFamily(db, { code, memberId: dad.id });
  const job = await addJob(db, mum, { title: 'Tap', room: 'Kitchen', assigneeId: dad.id });
  await setStatus(db, dad, job.id, { status: 'doing' });
  await expect(removeMember(db, mum, mum.id)).rejects.toThrow('yourself');
  await expect(removeMember(db, await stranger(db), dad.id)).rejects.toMatchObject({ status: 404 });
  await removeMember(db, mum, dad.id);
  expect(await whoIs(db, token)).toBeNull();
  expect(await getJob(db, mum, job.id)).toMatchObject({ assigneeId: null, status: 'todo' });
  expect((await getHistory(db, mum, job.id)).length).toBe(2);
  await expect(lookUpInvite(db, code)).rejects.toMatchObject({ status: 404 });
});
