import { api } from './api';

/** This phone's message subscription, if it has one. */
export async function currentSubscription() {
  if (!('serviceWorker' in navigator)) return null;
  const worker = await navigator.serviceWorker.getRegistration();
  return (await worker?.pushManager?.getSubscription()) ?? null;
}

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function subscribePhone(key: string) {
  await navigator.serviceWorker.register('/sw.js');
  const worker = await navigator.serviceWorker.ready;
  // An old subscription may belong to other keys, which would make the new one fail.
  await (await worker.pushManager.getSubscription())?.unsubscribe();
  const subscription = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) })
    .catch(() => { throw new Error('This phone could not turn messages on. Check your internet and try again.'); });
  await api('/push', 'POST', { subscription: subscription.toJSON(), confirm: true });
}
/** Tells the server about this phone again, in case it was signed out and back in. */
export async function restorePhone() {
  const subscription = await currentSubscription();
  if (subscription) await api('/push', 'POST', { subscription: subscription.toJSON() });
}
