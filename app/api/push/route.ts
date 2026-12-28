import { subscribe, unsubscribe } from '@/lib/push';
import { member } from '@/lib/route';

export const POST = member(({ db, me, body }) => subscribe(db, me, body));
export const DELETE = member(({ db, body }) => unsubscribe(db, body.endpoint));
