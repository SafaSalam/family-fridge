'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/components/api';
import { useFridge } from '@/components/Fridge';
import { Icon } from '@/components/Icon';
import { Magnet } from '@/components/Magnet';
import { noteStyle } from '@/components/note';
import { Nav } from '@/components/Nav';
import { PhonePrompt } from '@/components/PhoneMessages';
import { waitLabel } from '@/lib/dates';
import type { Job } from '@/lib/types';

const STATUS = { todo: 'To do', doing: 'Doing', stuck: 'Stuck', done: 'Done' };

function Note({ job }: { job: Job }) {
  const { person } = useFridge();
  const who = person(job.assigneeId);
  const free = !who && job.status === 'todo';
  return (
    <li><Link href={`/job/${job.id}`} className="note" style={noteStyle(job)}>
      <span className="note-magnet"><Magnet kind={who?.magnet ?? 'nobody'} emote={who?.emote} size={46} /></span>
      <span className="note-title">{job.title}</span>
      <span className="note-wait">{waitLabel(job)}{who && <span className="visually-hidden">, {who.name}</span>}</span>
      <span className={`tag ${free ? 'tag-free' : `tag-${job.status}`}`}>{free ? 'Needs someone' : STATUS[job.status]}</span>
    </Link></li>
  );
}

export default function FridgePage() {
  const { family, members, jobs, nudges, person, act } = useFridge();
  const [who, setWho] = useState<string | null>(null);
  const open = jobs.filter((j) => j.status !== 'done');
  const shown = who ? open.filter((j) => j.assigneeId === who) : open;
  return (
    <div className="screen">
      <header className="top"><div><h1>{family.name}</h1><span className="count">{shown.length} {shown.length === 1 ? 'job' : 'jobs'}</span></div><p>Notes turn yellow the longer they wait.</p></header>
      <div className="people filter" role="group" aria-label="Show jobs for">
        <button aria-pressed={!who} onClick={() => setWho(null)}><svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36"><rect x="4" y="4" width="12" height="12" rx="2" fill="#F4587A" /><rect x="20" y="4" width="12" height="12" rx="2" fill="#FFD02E" /><rect x="4" y="20" width="12" height="12" rx="2" fill="#7C93F2" /><rect x="20" y="20" width="12" height="12" rx="2" fill="#4F8A3C" /></svg><span>All</span></button>
        {members.map((m) => <button key={m.id} aria-pressed={who === m.id} onClick={() => setWho(m.id)}><Magnet kind={m.magnet} emote={m.emote} size={36} /><span>{m.name}</span></button>)}
      </div>
      <main className="body">
        <PhonePrompt />
        {nudges.map((n) => (
          <div key={n.id} className="nudge"><Link href={`/job/${n.jobId}`}><strong>{person(n.fromId)?.name ?? 'Someone'} {n.kind === 'asked' ? 'asked you' : 'reminded you'}</strong><span>{n.title}</span></Link>
            <button aria-label={`Dismiss: ${n.title}`} onClick={() => act(() => api('/nudges', 'POST', { id: n.id }))}><Icon name="close" size={20} /></button></div>
        ))}
        {shown.length > 0 ? <ul className="notes">{shown.map((j) => <Note key={j.id} job={j} />)}</ul>
          : who ? <p className="empty">{person(who)?.name} has nothing on the fridge.</p>
          : <div className="empty"><h2>The fridge is clear</h2><p>Spotted something that needs fixing? Put up the first note.</p><Link className="button" href="/add">Add a job</Link></div>}
      </main>
      <Nav on="/" />
    </div>
  );
}
