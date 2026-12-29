import { getBoard } from '@/lib/jobs';
import { member } from '@/lib/route';

export const GET = member(({ db, me }) => getBoard(db, me.familyId));
