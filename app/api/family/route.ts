import { setRoundup } from '@/lib/family';
import { member } from '@/lib/route';

export const PATCH = member(({ db, me, body }) => setRoundup(db, me, body.roundup));
