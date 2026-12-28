import { embedded, type Db } from '@/lib/db';
import { joinFamily, startFamily, whoIs } from '@/lib/family';
import type { Me } from '@/lib/types';

export async function household() {
  const db = await embedded();
  const mum = (await whoIs(db, await startFamily(db, { familyName: 'Home', name: 'Mum', magnet: 'strawberry' })))!;
  const [{ code }] = await db.query<{ code: string }>('SELECT invite_code AS code FROM families WHERE id = $1', [mum.familyId]);
  const dad = (await whoIs(db, await joinFamily(db, { code, name: 'Dad', magnet: 'avocado' })))!;
  return { db, mum, dad, code };
}
export async function stranger(db: Db): Promise<Me> {
  return (await whoIs(db, await startFamily(db, { familyName: 'Next door', name: 'Neighbour', magnet: 'lemon' }, true)))!;
}
