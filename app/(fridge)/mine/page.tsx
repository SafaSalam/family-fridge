'use client';

import Link from 'next/link';
import { api } from '@/components/api';
import { useFridge } from '@/components/Fridge';
import { Icon } from '@/components/Icon';
import { Magnet } from '@/components/Magnet';
import { noteStyle } from '@/components/note';
import { Nav } from '@/components/Nav';
import { localDay, waitLabel } from '@/lib/dates';

export default function MinePage() {
  const { me, jobs, person, act } = useFridge();
  const mine = jobs.filter((j) => j.assigneeId === me.id);
  const left = mine.filter((j) => j.status !== 'done').length;
  const free = jobs.filter((j) => !j.assigneeId && j.status !== 'done');
  return (
    <div className="screen">
      <header className="top with-magnet"><Link href="/me" aria-label="Change your magnet"><Magnet kind={me.magnet} emote={me.emote} size={56} /></Link><div><h1>{me.name}’s jobs</h1><p>{left ? `${left} left to do` : 'All done for now'}</p></div></header>
      <main className="body narrow-body">
        {mine.length > 0 ? <ul className="list">{mine.map((j) => {
          const done = j.status === 'done';
          const from = j.createdBy && j.createdBy !== me.id ? person(j.createdBy)?.name : null;
          return <li key={j.id}><button className="tick" aria-pressed={done} aria-label={`${j.title}: done`} onClick={() => act(() => api(`/jobs/${j.id}`, 'PATCH', { do: 'status', status: done ? 'todo' : 'done', today: localDay() }))}><span>{done && <Icon name="check" size={20} />}</span></button>
            <Link href={`/job/${j.id}`} className={done ? 'is-done' : ''}><strong>{j.title}</strong><span>{done ? 'Done' : j.status === 'stuck' ? `Stuck${j.stuckNote ? `: ${j.stuckNote}` : ''}` : waitLabel(j)}{from && `, asked by ${from}`}</span></Link></li>;
        })}</ul> : <p>You have no jobs. Lucky you.</p>}
        <section><h2 className="big">Nobody has these yet</h2>
          {free.length ? <><p>Take one if you have a few minutes.</p><ul className="free">{free.map((j) => <li key={j.id} style={noteStyle(j)}><Link href={`/job/${j.id}`}><strong>{j.title}</strong><span>{waitLabel(j)}</span></Link><button className="button small" aria-label={`I’ll do it: ${j.title}`} onClick={() => act(() => api(`/jobs/${j.id}`, 'PATCH', { do: 'take' }))}>I’ll do it</button></li>)}</ul></>
            : <p>Every job has someone on it.</p>}</section>
      </main>
      <Nav on="/mine" />
    </div>
  );
}
