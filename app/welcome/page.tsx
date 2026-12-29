'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/components/api';
import { MagnetPicker } from '@/components/MagnetPicker';
import { Magnet } from '@/components/Magnet';
import type { MagnetKind } from '@/lib/types';

export default function WelcomePage() {
  const router = useRouter();
  const [familyName, setFamilyName] = useState('Our fridge');
  const [name, setName] = useState('');
  const [magnet, setMagnet] = useState<MagnetKind | null>('strawberry');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<boolean | null>(null);
  // If the check fails, show the form: saving it is checked again anyway.
  useEffect(() => { api<{ open: boolean }>('/families').then((r) => setOpen(r.open), () => setOpen(true)); }, []);
  if (open === null) return <main className="screen center"><p role="status">Opening the fridge…</p></main>;
  if (!open) return <main className="screen center"><Magnet kind="strawberry" size={96} /><h1>This fridge belongs to a family</h1><p>Are you one of them? Open the invite link they sent you. Someone can find it under Family, then Invite someone.</p></main>;
  return (
    <main className="screen narrow">
      <form className="form" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError('');
        try { await api('/families', 'POST', { familyName, name, magnet }); router.replace('/'); }
        catch (problem) { setError((problem as Error).message); setBusy(false); }
      }}>
        <div className="form-body welcome">
          <div><h1>Start your family’s fridge</h1><p>One place for every job around the house, so nothing gets forgotten. Is your family already here? Open the invite link they sent you.</p></div>
          <div><label htmlFor="family">Name the fridge</label><input id="family" className="field" value={familyName} maxLength={40} onChange={(e) => setFamilyName(e.target.value)} /></div>
          <div><label htmlFor="name">What does the family call you?</label><input id="name" className="field" value={name} maxLength={24} autoComplete="off" onChange={(e) => setName(e.target.value)} /></div>
          <section><h2>Pick your magnet</h2><MagnetPicker value={magnet} onPick={setMagnet} /></section>
        </div>
        <div className="form-foot">{error && <p className="error" role="alert">{error}</p>}<button className="button" disabled={busy}>Open the fridge</button></div>
      </form>
    </main>
  );
}
