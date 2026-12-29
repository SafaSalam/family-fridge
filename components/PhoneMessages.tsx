'use client';

import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { usePhone } from './usePhone';

const INSTALL = 'On iPhone, tap Share, then Add to Home Screen. Open the fridge from there to turn these on.';
const HELP = {
  checking: 'Checking this phone…', on: 'Reminders reach you even when the app is closed.', off: 'Get asked, reminded and nudged once a day, even when the app is closed.',
  blocked: 'Blocked. Allow notifications for this app in your phone’s settings, then come back.', 'needs-install': INSTALL, unsupported: 'This browser cannot show notifications. Try Chrome.',
};

/** The switch on the Family screen. */
export function PhoneMessages() {
  const { state, turnOn, turnOff } = usePhone();
  return (
    <div className="setting"><div><strong id="phone">Notifications on this phone</strong><span>{HELP[state]}</span>
      {state === 'on' && <button className="text-button" onClick={turnOn}>Send a test</button>}</div>
      {(state === 'on' || state === 'off') && <button className="switch" role="switch" aria-checked={state === 'on'} aria-labelledby="phone" onClick={state === 'on' ? turnOff : turnOn}><span /></button>}</div>
  );
}

const LATER = 'fridge-ask-later';
const WEEK = 7 * 86_400_000;
/** Asks on the fridge itself, because nobody goes looking for the switch. Not now hides it for a week. */
export function PhonePrompt() {
  const { state, turnOn } = usePhone();
  const [hidden, setHidden] = useState(true);
  useEffect(() => { try { setHidden(Date.now() - Number(localStorage.getItem(LATER)) < WEEK); } catch { setHidden(false); } }, []);
  if (hidden || (state !== 'off' && state !== 'needs-install')) return null;
  const later = () => { try { localStorage.setItem(LATER, String(Date.now())); } catch { /* asks again next time */ } setHidden(true); };
  return (
    <div className="prompt"><div><strong>Get reminders on your phone</strong><p>{state === 'off' ? 'They show with your other notifications, even when the app is closed.' : INSTALL}</p>
      {state === 'off' && <button className="button small" onClick={turnOn}>Turn on</button>}</div>
      <button className="close" aria-label="Not now" onClick={later}><Icon name="close" size={20} /></button></div>
  );
}
