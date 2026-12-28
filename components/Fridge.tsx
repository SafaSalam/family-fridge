'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { FridgeState, Member } from '@/lib/types';
import { ApiError, api } from './api';
import { restorePhone } from './phone';

interface Fridge extends FridgeState {
  refresh: () => Promise<void>;
  /** Runs a change, refreshes, and shows the message if it fails. Resolves to whether it worked. */
  act: (change: () => Promise<unknown>) => Promise<boolean>;
  say: (message: string) => void;
  person: (id: string | null) => Member | undefined;
}
const Context = createContext<Fridge | null>(null);
export function useFridge(): Fridge {
  const fridge = useContext(Context);
  if (!fridge) throw new Error('useFridge needs FridgeProvider');
  return fridge;
}

const POLL = 10_000;

export function FridgeProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<FridgeState | null>(null);
  const [message, setMessage] = useState('');
  const [offline, setOffline] = useState('');
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const next = await api<FridgeState>('/state');
      // An older answer that arrives late must not undo a newer one.
      if (turn === latest.current) { setState(next); setOffline(''); }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) router.replace('/welcome');
      else if (turn === latest.current) setOffline((error as Error).message);
    }
  }, [router]);

  useEffect(() => {
    void refresh();
    const tick = () => { if (document.visibilityState === 'visible') void refresh(); };
    const timer = setInterval(tick, POLL);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [refresh]);

  const signedIn = state?.me.id;
  useEffect(() => { if (signedIn) restorePhone().catch(() => {}); }, [signedIn]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const act = useCallback(async (change: () => Promise<unknown>) => {
    try { await change(); return true; }
    catch (error) { setMessage((error as Error).message); return false; }
    finally { await refresh(); }
  }, [refresh]);

  if (!state) {
    return <main className="screen center"><p role="status">{offline || 'Opening the fridge…'}</p>{offline && <button className="button" onClick={() => void refresh()}>Try again</button>}</main>;
  }
  return (
    <Context value={{ ...state, refresh, act, say: setMessage, person: (id) => state.members.find((m) => m.id === id) }}>
      {offline && <p className="offline" role="status">{offline}</p>}
      {children}
      <div className="toast" role="status">{message && <p>{message}</p>}</div>
    </Context>
  );
}
