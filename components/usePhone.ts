'use client';

import { useEffect, useState } from 'react';
import { api } from './api';
import { useFridge } from './Fridge';
import { currentSubscription, subscribePhone } from './phone';

/** checking until we know; needs-install is an iPhone that has not been added to the Home Screen. */
export type PhoneState = 'checking' | 'on' | 'off' | 'blocked' | 'needs-install' | 'unsupported';

async function look(): Promise<PhoneState> {
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
    return /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'needs-install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && await currentSubscription() ? 'on' : 'off';
}

export function usePhone() {
  const { pushKey, act, say } = useFridge();
  const [state, setState] = useState<PhoneState>('checking');
  const check = () => look().then(setState, () => setState('off'));
  useEffect(() => { void check(); }, []);

  async function turnOn() {
    if (await Notification.requestPermission() === 'granted') {
      if (await act(() => subscribePhone(pushKey))) say('Sent a test message. It should show up in your notifications.');
    } else say('Notifications are blocked. Allow them for this app in your phone’s settings.');
    await check();
  }
  async function turnOff() {
    const subscription = await currentSubscription();
    if (subscription && await act(() => api('/push', 'DELETE', { endpoint: subscription.endpoint }))) await subscription.unsubscribe();
    await check();
  }
  return { state, turnOn, turnOff };
}
