import { remind } from '@/lib/jobs';
import { phoneTeller } from '@/lib/push';
import { member } from '@/lib/route';

export const POST = member(({ db, me, params }) => remind(db, me, params.id, phoneTeller(db)));
