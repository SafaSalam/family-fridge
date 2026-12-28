import { dismissNudge } from '@/lib/jobs';
import { member } from '@/lib/route';

export const POST = member(({ db, me, body }) => dismissNudge(db, me, body.id));
