import { addJob } from '@/lib/jobs';
import { phoneTeller } from '@/lib/push';
import { member } from '@/lib/route';

export const POST = member(({ db, me, body }) => addJob(db, me, body, phoneTeller(db)));
