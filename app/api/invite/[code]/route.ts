import { lookUpInvite } from '@/lib/family';
import { open } from '@/lib/route';

export const GET = open(async ({ db, params }) => {
  const { name, members } = await lookUpInvite(db, params.code);
  return { name, members };
});
