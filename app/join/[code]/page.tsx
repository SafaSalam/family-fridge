'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/components/api';
import { MagnetPicker } from '@/components/MagnetPicker';
import { Magnet } from '@/components/Magnet';
import { MAGNETS, type MagnetKind, type Member } from '@/lib/types';

export default function JoinPage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [family, setFamily] = useState<{ name: string; members: Member[] } | null>(null);
  const [name, setName] = useState('');
  const [magnet, setMagnet] = useState<MagnetKind | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api<{ name: string; members: Member[] }>(`/invite/${code}`).then(setFamily, (e) => setError(e.message)); }, [code]);

  async function join(who: object) {
    setBusy(true); setError('');
    try { await api('/join', 'POST', { code, ...who }); router.replace('/'); }
    catch (problem) {
      setError((problem as Error).message); setBusy(false); setMagnet(null);
      api<{ name: string; members: Member[] }>(`/invite/${code}`).then(setFamily, () => {});
    }
  }
  if (!family) return <main className="screen center"><p role="status">{error || 'Checking your invite…'}</p></main>;
  const full = family.members.length >= MAGNETS.length;
  return (
    <main className="screen narrow">
      <form className="form" onSubmit={(e) => { e.preventDefault(); if (!magnet) setError('Pick a magnet.'); else void join({ name, magnet }); }}>
        <div className="form-body welcome">
          <div><h1>{full ? 'Welcome back' : 'Pick your magnet'}</h1><p>You’re invited to “{family.name}”. {!full && 'Your magnet goes on every job you take.'}</p></div>
          {!full && <><MagnetPicker taken={family.members} value={magnet} onPick={setMagnet} />
            <div><label htmlFor="name">What does the family call you?</label><input id="name" className="field" value={name} maxLength={24} autoComplete="off" onChange={(e) => setName(e.target.value)} /></div></>}
          <section><h2>Already joined on another phone?</h2><p>Tap your name to sign in here.</p>
            <div className="people">{family.members.map((m) => <button key={m.id} type="button" disabled={busy} onClick={() => join({ memberId: m.id })}><Magnet kind={m.magnet} emote={m.emote} size={42} /><span>{m.name}</span></button>)}</div></section>
        </div>
        <div className="form-foot">{error && <p className="error" role="alert">{error}</p>}{!full && <button className="button" disabled={busy}>Open the fridge</button>}</div>
      </form>
    </main>
  );
}
