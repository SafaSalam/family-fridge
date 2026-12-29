import { createHash, randomBytes, randomInt } from 'node:crypto';
import type { Db } from './db';
import { Problem, id, oneOf, text } from './check';
import { EMOTES, MAGNETS, type Me, type Member } from './types';

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const inviteCode = () => Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join('');

async function signIn(db: Db, memberId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await db.query('INSERT INTO sessions (token_hash, member_id) VALUES ($1, $2)', [hash(token), memberId]);
  return token;
}

/** A site belongs to the first family that uses it, unless its owner allows more. */
export async function canStart(db: Db, allowMore = false): Promise<boolean> {
  return allowMore || (await db.query('SELECT 1 FROM families LIMIT 1')).length === 0;
}

export async function startFamily(db: Db, input: Record<string, unknown>, allowMore = false): Promise<string> {
  if (!await canStart(db, allowMore)) throw new Problem(403, 'This fridge already belongs to a family. Ask them for an invite link.');
  const family = text(input.familyName, 'a name for the fridge', 40);
  const name = text(input.name, 'your name', 24);
  const magnet = oneOf(input.magnet, MAGNETS, 'magnet');
  // One statement, so a family is never left without its first member.
  const [row] = await db.query<{ id: string }>(
    `WITH f AS (INSERT INTO families (name, invite_code) VALUES ($1, $2) RETURNING id)
     INSERT INTO members (family_id, name, magnet) SELECT id, $3, $4 FROM f RETURNING id`,
    [family, inviteCode(), name, magnet]);
  return signIn(db, row.id);
}

export async function lookUpInvite(db: Db, code: string) {
  const [family] = await db.query<{ id: string; name: string }>('SELECT id, name FROM families WHERE invite_code = $1', [code]);
  if (!family) throw new Problem(404, 'This invite link does not work. Ask your family for a new one.');
  return { familyId: family.id, name: family.name, members: await listMembers(db, family.id) };
}

/** Adds a new person, or signs an existing one in on another phone when memberId is given. */
export async function joinFamily(db: Db, input: Record<string, unknown>): Promise<string> {
  const family = await lookUpInvite(db, String(input.code ?? ''));
  if (input.memberId) {
    const known = family.members.find((m) => m.id === input.memberId);
    if (!known) throw new Problem(404, 'That person is not in this family.');
    return signIn(db, known.id);
  }
  const name = text(input.name, 'your name', 24);
  const magnet = oneOf(input.magnet, MAGNETS, 'magnet');
  const [row] = await db.query<{ id: string }>(
    'INSERT INTO members (family_id, name, magnet) VALUES ($1, $2, $3) ON CONFLICT (family_id, magnet) DO NOTHING RETURNING id',
    [family.familyId, name, magnet]);
  if (!row) throw new Problem(409, 'Someone just took that magnet. Pick another one.');
  return signIn(db, row.id);
}

export async function whoIs(db: Db, token: string | undefined): Promise<Me | null> {
  if (!token) return null;
  const [me] = await db.query<Me>(
    `SELECT m.id, m.name, m.magnet, m.emote, m.family_id AS "familyId" FROM sessions s JOIN members m ON m.id = s.member_id WHERE s.token_hash = $1`,
    [hash(token)]);
  return me ?? null;
}
export async function signOut(db: Db, token: string) {
  await db.query('DELETE FROM sessions WHERE token_hash = $1', [hash(token)]);
}
export function listMembers(db: Db, familyId: string): Promise<Member[]> {
  return db.query<Member>('SELECT id, name, magnet, emote FROM members WHERE family_id = $1 ORDER BY created_at, id', [familyId]);
}
/** Swaps the person's own magnet, emote or both. Anything left out stays as it is. */
export async function changeLook(db: Db, me: Me, input: Record<string, unknown>) {
  const magnet = 'magnet' in input ? oneOf(input.magnet, MAGNETS, 'magnet') : null;
  const emote = 'emote' in input ? oneOf(input.emote, ['', ...EMOTES], 'emote') : null;
  try {
    await db.query('UPDATE members SET magnet = coalesce($2, magnet), emote = coalesce($3, emote) WHERE id = $1', [me.id, magnet, emote]);
  } catch (error) {
    // 23505: the database keeps each magnet to one person.
    if ((error as { code?: string }).code === '23505') throw new Problem(409, 'Someone else has that magnet. Pick another one.');
    throw error;
  }
}
export async function setRoundup(db: Db, me: Me, on: unknown) {
  if (typeof on !== 'boolean') throw new Problem(400, 'Choose on or off.');
  await db.query('UPDATE families SET roundup = $1 WHERE id = $2', [on, me.familyId]);
}
/** Makes the old invite link stop working. Can also sign out every phone except the one asking. */
export async function newInvite(db: Db, me: Me, keep?: { token: string; endpoint: unknown }) {
  await db.query('UPDATE families SET invite_code = $1 WHERE id = $2', [inviteCode(), me.familyId]);
  if (!keep) return;
  const family = 'member_id IN (SELECT id FROM members WHERE family_id = $1)';
  await db.query(`DELETE FROM sessions WHERE ${family} AND token_hash <> $2`, [me.familyId, hash(keep.token)]);
  await db.query(`DELETE FROM push_subscriptions WHERE ${family} AND endpoint <> $2`, [me.familyId, String(keep.endpoint ?? '')]);
}
/** Signs the person out everywhere and frees their jobs. The invite link changes so they cannot come straight back. */
export async function removeMember(db: Db, me: Me, memberId: unknown) {
  const who = await relative(db, me, memberId);
  if (who.id === me.id) throw new Problem(400, 'You cannot remove yourself. Ask someone else in the family.');
  await newInvite(db, me);
  await db.query(`UPDATE jobs SET status = 'todo' WHERE assignee_id = $1 AND status = 'doing'`, [who.id]);
  await db.query('DELETE FROM members WHERE id = $1', [who.id]);
}
/** The person with this id, but only if they are in the same family. */
export async function relative(db: Db, me: Me, memberId: unknown): Promise<Member> {
  const [member] = await db.query<Member>('SELECT id, name, magnet, emote FROM members WHERE id = $1 AND family_id = $2', [id(memberId), me.familyId]);
  if (!member) throw new Problem(404, 'That person is not in your family.');
  return member;
}
