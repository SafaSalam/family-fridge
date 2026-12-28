export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}
export async function api<T = unknown>(path: string, method = 'GET', body: object = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, method === 'GET' ? undefined : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'No connection. Check your internet and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? 'Something went wrong. Try again in a moment.');
  return data as T;
}
