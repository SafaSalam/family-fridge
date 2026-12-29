import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { changeLook, joinFamily, listMembers, lookUpInvite, setRoundup, signOut, startFamily, whoIs } from '@/lib/family';
import { EMOTES, MAGNETS } from '@/lib/types';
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
it('lets people change their magnet and emote, but not to one that is taken', async () => {
  const { db, mum, dad } = await household();
  await changeLook(db, dad, { magnet: 'panda', emote: 'sleepy' });
  await changeLook(db, dad, { emote: 'cool' });
  await changeLook(db, mum, { magnet: 'avocado' }); // free now that Dad has swapped
  expect((await listMembers(db, mum.familyId)).map((m) => [m.magnet, m.emote])).toEqual([['avocado', ''], ['panda', 'cool']]);
  await expect(changeLook(db, mum, { magnet: 'panda' })).rejects.toMatchObject({ status: 409 });
  await expect(changeLook(db, mum, { magnet: 'nobody' })).rejects.toMatchObject({ status: 400 });
  await expect(changeLook(db, mum, { emote: '../x' })).rejects.toMatchObject({ status: 400 });
  await changeLook(db, dad, { emote: '' });
  expect((await listMembers(db, mum.familyId))[1].emote).toBe('');
});
it('has a picture for every magnet and emote, and no name twice', () => {
  expect(new Set(MAGNETS).size).toBe(MAGNETS.length);
  for (const file of [...MAGNETS.map((m) => `magnets/${m}`), ...EMOTES.map((e) => `emotes/${e}`)]) expect(existsSync(`public/${file}.webp`), file).toBe(true);
});
