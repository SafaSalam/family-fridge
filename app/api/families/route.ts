import { canStart, startFamily } from '@/lib/family';
import { open, setSession } from '@/lib/route';

const allowMore = () => process.env.ALLOW_NEW_FRIDGES === '1';

export const GET = open(async ({ db }) => ({ open: await canStart(db, allowMore()) }));
export const POST = open(async ({ db, body }) => setSession(await startFamily(db, body, allowMore())));
