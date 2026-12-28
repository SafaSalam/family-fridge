import { getPhoto } from '@/lib/jobs';
import { member } from '@/lib/route';

export const GET = member(async ({ db, me, params }) => {
  const { type, bytes } = await getPhoto(db, me, params.id);
  return new Response(new Uint8Array(bytes), { headers: { 'content-type': type, 'cache-control': 'private, no-cache', 'x-content-type-options': 'nosniff' } });
});
