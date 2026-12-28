import { cookies } from 'next/headers';
import { signOut } from '@/lib/family';
import { unsubscribe } from '@/lib/push';
import { COOKIE, member, sessionToken } from '@/lib/route';

/** Signs this phone out. The person and their jobs stay. */
export const POST = member(async ({ db, body }) => {
  if (body.endpoint) await unsubscribe(db, body.endpoint);
  await signOut(db, (await sessionToken())!);
  (await cookies()).delete(COOKIE);
});
