import { newInvite } from '@/lib/family';
import { member, sessionToken } from '@/lib/route';

export const POST = member(async ({ db, me, body }) =>
  newInvite(db, me, body.signOutOthers === true ? { token: (await sessionToken())!, endpoint: body.endpoint } : undefined));
