/** An error whose message is meant for the person using the app. */
export class Problem extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}
export function text(value: unknown, what: string, max: number): string {
  const clean = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!clean) throw new Problem(400, `Add ${what}.`);
  if (clean.length > max) throw new Problem(400, `Keep ${what} under ${max} characters.`);
  return clean;
}
export function oneOf<T extends string>(value: unknown, options: readonly T[], what: string): T {
  if (!options.includes(value as T)) throw new Problem(400, `Pick a ${what}.`);
  return value as T;
}
export function id(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) throw new Problem(404, 'Not found.');
  return value;
}
