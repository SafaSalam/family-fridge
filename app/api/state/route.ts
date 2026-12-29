import { listMembers } from '@/lib/family';
import { listJobs, listNudges } from '@/lib/jobs';
import { pushKeys } from '@/lib/push';
import { member } from '@/lib/route';
import type { FridgeState } from '@/lib/types';

export const GET = member(async ({ db, me }): Promise<FridgeState> => {
  const [[family], members, jobs, nudges, { publicKey }] = await Promise.all([
    db.query<FridgeState['family']>('SELECT name, invite_code AS "inviteCode", roundup FROM families WHERE id = $1', [me.familyId]),
    listMembers(db, me.familyId), listJobs(db, me.familyId), listNudges(db, me), pushKeys(db),
  ]);
  return { family, me: { id: me.id, name: me.name, magnet: me.magnet, emote: me.emote }, members, jobs, nudges, pushKey: publicKey };
});
