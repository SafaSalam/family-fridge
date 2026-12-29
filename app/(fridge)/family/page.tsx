'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/components/api';
import { useFridge } from '@/components/Fridge';
import { Magnet } from '@/components/Magnet';
import { Nav } from '@/components/Nav';
import { PhoneMessages } from '@/components/PhoneMessages';
import { currentSubscription } from '@/components/phone';
import { MAGNETS, type Member } from '@/lib/types';

export default function FamilyPage() {
  const router = useRouter();
  const { family, me, members, jobs, act, say } = useFridge();
  const finished = jobs.filter((j) => j.status === 'done').length;

  const [removing, setRemoving] = useState<Member | null>(null);
  const [renewing, setRenewing] = useState(false);

  async function renew(signOutOthers: boolean) {
    const subscription = await currentSubscription().catch(() => null);
    if (await act(() => api('/family/invite', 'POST', { signOutOthers, endpoint: subscription?.endpoint }))) {
      setRenewing(false);
      say('The old link no longer works. Tap Invite someone to share the new one.');
    }
  }
  async function invite() {
    const url = `${location.origin}/join/${family.inviteCode}`;
    try {
      if (navigator.share) await navigator.share({ title: `Join ${family.name}`, url });
      else { await navigator.clipboard.writeText(url); say('Invite link copied. Send it to your family.'); }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') say(`Send them this link: ${url}`);
    }
  }
  return (
    <div className="screen">
      <header className="top"><div><h1>Family</h1></div><p>{finished ? `Together you finished ${finished} ${finished === 1 ? 'job' : 'jobs'} this week.` : 'Nothing finished yet this week.'}</p></header>
      <main className="body narrow-body">
        <ul className="list">{members.map((m) => {
          const theirs = jobs.filter((j) => j.assigneeId === m.id);
          const count = (...s: string[]) => theirs.filter((j) => s.includes(j.status)).length;
          const parts = [count('todo', 'doing') && `${count('todo', 'doing')} to do`, count('stuck') && `${count('stuck')} stuck`, count('done') && `${count('done')} done this week`].filter(Boolean);
          return <li key={m.id} className="member"><Magnet kind={m.magnet} emote={m.emote} size={46} /><div><strong>{m.name}{m.id === me.id && ' (you)'}</strong><span>{parts.join(', ') || 'No jobs right now'}</span></div>{m.id === me.id ? <Link className="text-button" href="/me">Change magnet</Link> : <button className="text-button" aria-label={`Remove ${m.name}`} onClick={() => setRemoving(m)}>Remove</button>}</li>;
        })}</ul>
        {removing && <div className="confirm" role="group" aria-label={`Remove ${removing.name}`}><strong>Remove {removing.name}?</strong><p>Their jobs go back on the fridge for anyone. The invite link changes too, so an old copy will not let them back in.</p>
          <button className="button" onClick={async () => { if (await act(() => api(`/members/${removing.id}`, 'DELETE'))) { say(`${removing.name} was removed.`); setRemoving(null); } }}>Remove {removing.name}</button>
          <button className="text-button" onClick={() => setRemoving(null)}>Keep {removing.name}</button></div>}
        {members.length < MAGNETS.length ? <button className="button light" onClick={invite}>Invite someone</button> : <p>Every magnet is taken, so the fridge is full.</p>}
        <PhoneMessages />
        <div className="setting"><div><strong id="roundup">Daily reminder</strong><span>Once a day, everyone with notifications on hears about jobs still waiting.</span></div>
          <button className="switch" role="switch" aria-checked={family.roundup} aria-labelledby="roundup" onClick={() => act(() => api('/family', 'PATCH', { roundup: !family.roundup }))}><span /></button></div>
        {renewing ? <div className="confirm" role="group" aria-label="Make a new invite link"><strong>Make a new invite link?</strong><p>The old one stops working. If a stranger may have used it, sign out the other phones too. Your family then needs the new link to get back in.</p>
          <button className="button" onClick={() => renew(false)}>New link only</button>
          <button className="button" onClick={() => renew(true)}>New link and sign out other phones</button>
          <button className="text-button" onClick={() => setRenewing(false)}>Keep the old link</button></div>
          : <button className="text-button" onClick={() => setRenewing(true)}>Make a new invite link</button>}
        <button className="text-button" onClick={async () => {
          const subscription = await currentSubscription().catch(() => null);
          if (await act(() => api('/leave', 'POST', { endpoint: subscription?.endpoint }))) { await subscription?.unsubscribe(); router.replace('/welcome'); }
        }}>Sign out on this phone</button>
      </main>
      <Nav on="/family" />
    </div>
  );
}
