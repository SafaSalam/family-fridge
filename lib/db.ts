import { SCHEMA } from './schema';

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: url, max: 5 });
    await pool.query(SCHEMA);
    return { query: async (sql, params) => (await pool.query(sql, params)).rows };
  }
  if (process.env.VERCEL) {
    throw new Error('DATABASE_URL is not set. Connect a Postgres database to this project; see the README.');
  }
  const { mkdirSync } = await import('node:fs');
  mkdirSync('.data', { recursive: true });
  return embedded('.data/fridge');
}

/** Postgres running inside this process. No folder means it lives in memory only. */
export async function embedded(folder?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const lite = new PGlite(folder);
  await lite.exec(SCHEMA);
  return { query: async <T,>(sql: string, params?: unknown[]) => (await lite.query<T>(sql, params)).rows };
}

// Kept on globalThis because each route is bundled separately and must share one connection.
const store = globalThis as typeof globalThis & { __fridgeDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__fridgeDb ??= connect().catch((error) => {
    store.__fridgeDb = undefined;
    throw error;
  });
  return store.__fridgeDb;
}
