import { listMembers } from '@/lib/family';
import { listJobs, listNudges } from '@/lib/jobs';
import { pushKey } from '@/lib/push';
import { member } from '@/lib/route';
import type { FridgeState } from '@/lib/types';

export const GET = member(async ({ db, me }): Promise<FridgeState> => {
  const [[family], members, jobs, nudges] = await Promise.all([
    db.query<FridgeState['family']>('SELECT name, invite_code AS "inviteCode", roundup FROM families WHERE id = $1', [me.familyId]),
    listMembers(db, me.familyId), listJobs(db, me.familyId), listNudges(db, me),
  ]);
  return { family, me: { id: me.id, name: me.name, magnet: me.magnet }, members, jobs, nudges, pushKey: pushKey() };
});
