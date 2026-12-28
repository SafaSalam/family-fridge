'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/components/api';
import { FruitPicker } from '@/components/FruitPicker';
import type { MagnetKind } from '@/lib/types';

export default function WelcomePage() {
  const router = useRouter();
  const [familyName, setFamilyName] = useState('Our fridge');
  const [name, setName] = useState('');
  const [magnet, setMagnet] = useState<MagnetKind | null>('strawberry');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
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
          <section><h2>Pick your magnet</h2><FruitPicker value={magnet} onPick={setMagnet} /></section>
        </div>
        <div className="form-foot">{error && <p className="error" role="alert">{error}</p>}<button className="button" disabled={busy}>Open the fridge</button></div>
      </form>
    </main>
  );
}
