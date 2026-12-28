import { joinFamily } from '@/lib/family';
import { open, setSession } from '@/lib/route';

export const POST = open(async ({ db, body }) => setSession(await joinFamily(db, body)));
