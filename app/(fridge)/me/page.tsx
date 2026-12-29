'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/components/api';
import { useFridge } from '@/components/Fridge';
import { Magnet } from '@/components/Magnet';
import { EmotePicker, MagnetPicker } from '@/components/MagnetPicker';
import { BackHeader } from '@/components/Nav';

export default function MyMagnetPage() {
  const router = useRouter();
  const { me, members, act, say } = useFridge();
  const [magnet, setMagnet] = useState(me.magnet);
  const [emote, setEmote] = useState(me.emote);
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    if (await act(() => api('/me', 'PATCH', { magnet, emote }))) { say('Your magnet is changed on every job.'); router.push('/family'); }
    else setBusy(false);
  }
  return (
    <div className="screen narrow">
      <BackHeader title="Your magnet" href="/family" />
      <form className="form" onSubmit={save}>
        <div className="form-body">
          <div className="look"><Magnet kind={magnet} emote={emote} size={120} /><strong>{me.name}</strong></div>
          <section><h2>Pick a magnet</h2><MagnetPicker taken={members.filter((m) => m.id !== me.id)} value={magnet} onPick={setMagnet} /></section>
          <section><h2>Add an emote</h2><EmotePicker value={emote} onPick={setEmote} /></section>
        </div>
        <div className="form-foot"><button className="button" disabled={busy}>Save</button></div>
      </form>
    </div>
  );
}
