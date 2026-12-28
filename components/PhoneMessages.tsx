'use client';

import { useEffect, useState } from 'react';
import { api } from './api';
import { useFridge } from './Fridge';

export async function currentSubscription() {
  if (!('serviceWorker' in navigator)) return null;
  const worker = await navigator.serviceWorker.getRegistration();
  return (await worker?.pushManager?.getSubscription()) ?? null;
}
const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Shown only when the server has been set up to send phone messages. */
export function PhoneMessages() {
  const { pushKey, act, say } = useFridge();
  const [on, setOn] = useState(false);
  const [supported, setSupported] = useState(true);
  useEffect(() => {
    setSupported('serviceWorker' in navigator && 'PushManager' in window);
    void currentSubscription().then((s) => setOn(!!s && Notification.permission === 'granted')).catch(() => {});
  }, []);
  if (!pushKey) return null;

  async function turnOn() {
    if (await Notification.requestPermission() !== 'granted') return say('Messages are blocked. Allow them in your phone’s settings.');
    const ok = await act(async () => {
      await navigator.serviceWorker.register('/sw.js');
      const worker = await navigator.serviceWorker.ready;
      const subscription = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(pushKey!) });
      await api('/push', 'POST', { subscription: subscription.toJSON() });
    });
    setOn(ok);
  }
  async function turnOff() {
    const subscription = await currentSubscription();
    if (subscription && await act(() => api('/push', 'DELETE', { endpoint: subscription.endpoint }))) { await subscription.unsubscribe(); setOn(false); }
  }
  return (
    <div className="setting"><div><strong id="phone">Messages on this phone</strong><span>{supported ? 'When someone asks or reminds you.' : 'On iPhone, first tap Share, then Add to Home Screen, and open it from there.'}</span></div>
      {supported && <button className="switch" role="switch" aria-checked={on} aria-labelledby="phone" onClick={on ? turnOff : turnOn}><span /></button>}</div>
  );
}
