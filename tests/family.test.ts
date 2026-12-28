import { expect, it } from 'vitest';
import { joinFamily, listMembers, lookUpInvite, setRoundup, signOut, startFamily, whoIs } from '@/lib/family';
import { household } from './helpers';

it('lets people join by invite and sign in again on another phone', async () => {
  const { db, mum, dad, code } = await household();
  expect((await listMembers(db, mum.familyId)).map((m) => m.name)).toEqual(['Mum', 'Dad']);
  const token = await joinFamily(db, { code, memberId: dad.id });
  expect((await whoIs(db, token))?.id).toBe(dad.id);
  await signOut(db, token);
  expect(await whoIs(db, token)).toBeNull();
});
it('gives each magnet to one person only', async () => {
  const { db, code } = await household();
  await expect(joinFamily(db, { code, name: 'Sam', magnet: 'avocado' })).rejects.toThrow('took that magnet');
});
it('refuses wrong invites, unknown people and empty names', async () => {
  const { db, mum, code } = await household();
  await expect(lookUpInvite(db, 'nope')).rejects.toThrow('does not work');
  await expect(joinFamily(db, { code, memberId: mum.familyId })).rejects.toThrow('not in this family');
  await expect(startFamily(db, { familyName: 'X', name: '  ', magnet: 'lemon' }, true)).rejects.toThrow('Add your name');
  await expect(setRoundup(db, mum, 'yes')).rejects.toThrow();
});
