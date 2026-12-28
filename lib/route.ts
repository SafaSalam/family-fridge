import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { Problem } from './check';
import { getDb, type Db } from './db';
import { whoIs } from './family';
import type { Me } from './types';

export const COOKIE = 'fridge';

export async function setSession(token: string) {
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' && !process.env.ALLOW_HTTP, path: '/', maxAge: 60 * 60 * 24 * 365 });
}
export async function sessionToken() {
  return (await cookies()).get(COOKIE)?.value;
}

type Params = Record<string, string>;
type Context = { params: Promise<Params> };
interface Call { db: Db; body: Record<string, unknown>; params: Params; request: Request }

async function answer(request: Request, context: Context, run: (call: Call) => Promise<unknown>) {
  try {
    let body: Record<string, unknown> = {};
    if (request.method !== 'GET') {
      // Requiring JSON keeps other sites from posting forms here.
      if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Problem(415, 'Send JSON.');
      const sent: unknown = await request.json().catch(() => null);
      if (!sent || typeof sent !== 'object' || Array.isArray(sent)) throw new Problem(400, 'Send JSON.');
      body = sent as Record<string, unknown>;
    }
    const result = await run({ db: await getDb(), body, params: await context.params, request });
    return result instanceof Response ? result : NextResponse.json(result ?? { ok: true }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    if (error instanceof Problem) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error(error);
    return NextResponse.json({ error: 'Something went wrong on our side. Try again in a moment.' }, { status: 500 });
  }
}
/** A route anyone can call. */
export const open = (run: (call: Call) => Promise<unknown>) => (request: Request, context: Context) => answer(request, context, run);
/** A route for signed-in family members. */
export const member = (run: (call: Call & { me: Me }) => Promise<unknown>) => (request: Request, context: Context) =>
  answer(request, context, async (call) => {
    const me = await whoIs(call.db, await sessionToken());
    if (!me) throw new Problem(401, 'Join your family first.');
    return run({ ...call, me });
  });
