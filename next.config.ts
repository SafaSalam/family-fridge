import type { NextConfig } from 'next';

const config: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'web-push'],
  // Phones can keep pictures for a month. Magnet.tsx changes the address when one is redrawn.
  headers: async () => ['/magnets/:file*', '/emotes/:file*'].map((source) => ({ source, headers: [{ key: 'cache-control', value: 'public, max-age=2592000' }] })),
};
export default config;
