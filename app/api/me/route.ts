import { changeLook } from '@/lib/family';
import { member } from '@/lib/route';

export const PATCH = member(({ db, me, body }) => changeLook(db, me, body));
