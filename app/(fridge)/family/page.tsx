'use client';

import { useRouter } from 'next/navigation';
import { api } from '@/components/api';
import { useFridge } from '@/components/Fridge';
import { Magnet } from '@/components/Magnet';
import { Nav } from '@/components/Nav';
import { PhoneMessages, currentSubscription } from '@/components/PhoneMessages';
import { MAGNETS } from '@/lib/types';

export default function FamilyPage() {
  const router = useRouter();
  const { family, me, members, jobs, pushKey, act, say } = useFridge();
  const finished = jobs.filter((j) => j.status === 'done').length;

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
          return <li key={m.id} className="member"><Magnet kind={m.magnet} size={46} /><div><strong>{m.name}{m.id === me.id && ' (you)'}</strong><span>{parts.join(', ') || 'No jobs right now'}</span></div></li>;
        })}</ul>
        {members.length < MAGNETS.length ? <button className="button light" onClick={invite}>Invite someone</button> : <p>Every magnet is taken, so the fridge is full.</p>}
        <PhoneMessages />
        {pushKey && <div className="setting"><div><strong id="roundup">Sunday round-up</strong><span>Every Sunday, everyone with messages on gets the open jobs.</span></div>
          <button className="switch" role="switch" aria-checked={family.roundup} aria-labelledby="roundup" onClick={() => act(() => api('/family', 'PATCH', { roundup: !family.roundup }))}><span /></button></div>}
        <button className="text-button" onClick={async () => {
          const subscription = await currentSubscription().catch(() => null);
          if (await act(() => api('/leave', 'POST', { endpoint: subscription?.endpoint }))) { await subscription?.unsubscribe(); router.replace('/welcome'); }
        }}>Sign out on this phone</button>
      </main>
      <Nav on="/family" />
    </div>
  );
}
