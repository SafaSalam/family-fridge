'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, api } from '@/components/api';
import { useFridge } from '@/components/Fridge';
import { Magnet } from '@/components/Magnet';
import { noteStyle } from '@/components/note';
import { BackHeader } from '@/components/Nav';
import { PeoplePicker } from '@/components/People';
import { agoLabel, localDay, waitLabel } from '@/lib/dates';
import type { Job, JobEvent, Status } from '@/lib/types';

const STEPS: [Status, string][] = [['todo', 'To do'], ['doing', 'Doing'], ['stuck', 'Stuck'], ['done', 'Done']];

export default function JobPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { me, members, jobs, person, act, say } = useFridge();
  const [data, setData] = useState<{ job: Job; history: JobEvent[] } | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [handing, setHanding] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [reminded, setReminded] = useState(false);

  const load = useCallback(async () => {
    try { setData(await api(`/jobs/${id}`)); setError(''); }
    catch (e) { if (e instanceof ApiError && e.status === 404) setError(e.message); else setData((old) => { if (!old) setError((e as Error).message); return old; }); }
  }, [id]);
  // The shared list refreshes on its own, so follow it to stay current.
  useEffect(() => { void load(); }, [load, jobs]);

  if (error || !data) return <div className="screen narrow"><BackHeader title="One job" /><p className="empty" role="status">{error || 'Finding the note…'}</p></div>;

  const { job, history } = data;
  const who = person(job.assigneeId);
  // Only the person who added a job may throw it away, unless they have left the family.
  const adder = person(job.createdBy);
  const mayRemove = !adder || adder.id === me.id;
  const change = (body: object) => act(() => api(`/jobs/${id}`, 'PATCH', body));
  const setStatus = (status: Status, stuckNote?: string) => change({ do: 'status', status, note: stuckNote, today: localDay() });
  const name = who?.id === me.id ? 'You' : who?.name;
  const line = {
    todo: who ? `${name} ${who.id === me.id ? 'have' : 'has'} this one. Not started yet.` : 'Nobody has this yet.',
    doing: who ? `${name} ${who.id === me.id ? 'are' : 'is'} working on it.` : 'Someone has started.',
    stuck: job.stuckNote ? `${job.stuckNote}. Everyone can see this, so anyone can help.` : 'Say what is missing so someone can help.',
    done: job.repeat === 'none' ? 'Sorted. The note is off the fridge.' : 'Sorted. The next one is already up.',
  }[job.status];

  return (
    <div className="screen narrow">
      <BackHeader title={job.room} />
      <main className="body detail">
        <div className="note note-big" style={noteStyle(job)}>
          <span className="note-magnet"><Magnet kind={who?.magnet ?? 'nobody'} emote={who?.emote} size={64} /></span>
          <h2>{job.title}</h2>
          <p>{who ? `${who.name} is on it.` : 'Needs someone.'} {job.status === 'done' ? 'Done.' : `${waitLabel(job)}.`}{job.repeat !== 'none' && ` Repeats every ${job.repeat}.`}</p>
          {job.hasPhoto && <img src={`/api/jobs/${id}/photo?v=${history[0]?.id ?? 0}`} alt={`Photo: ${job.title}`} />}
        </div>
        <section><h2>How is it going?</h2>
          <div className="steps" role="group" aria-label="Status">{STEPS.map(([s, label]) => <button key={s} className={`step-${s}`} aria-pressed={job.status === s} onClick={() => job.status !== s && setStatus(s)}>{label}</button>)}</div>
          <p>{line}</p>
          {job.status === 'stuck' && <form className="stuck-form" onSubmit={async (e) => { e.preventDefault(); if (note.trim() && await setStatus('stuck', note)) setNote(''); }}>
            <input className="field" aria-label="What is needed?" placeholder="What is needed? Like a 15 mm washer" maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} /><button className="button">Save</button></form>}
        </section>
        {handing && <section><h2>Who takes over?</h2><PeoplePicker label="Who takes over?" members={members} value={job.assigneeId} onPick={async (to) => { if (await change({ do: 'assign', assigneeId: to })) { setHanding(false); setReminded(false); } }} /></section>}
        <section><h2>What happened so far</h2>
          <ul className="history">{history.map((e) => { const by = person(e.memberId); return <li key={e.id}><Magnet kind={by?.magnet ?? 'nobody'} size={34} /><span>{by?.name ?? 'Someone'} {e.text}<small>{agoLabel(e.createdAt)}</small></span></li>; })}</ul></section>
        <div className="row"><Link className="text-button" href={`/job/${id}/edit`}>Change details</Link>
          {!mayRemove ? <p className="hint">Only {adder.name} can throw this away.</p> : removing ? <><button className="text-button danger" onClick={async () => { if (await act(() => api(`/jobs/${id}`, 'DELETE'))) router.push('/'); }}>Yes, throw it away</button><button className="text-button" onClick={() => setRemoving(false)}>Keep it</button></>
            : <button className="text-button" onClick={() => setRemoving(true)}>Throw away</button>}</div>
      </main>
      {job.status !== 'done' && <div className="form-foot row">
        {!who ? <button className="button" onClick={() => change({ do: 'take' })}>I’ll do it</button>
          : who.id !== me.id ? <button className="button" disabled={reminded} onClick={async () => { if (await act(() => api(`/jobs/${id}/remind`, 'POST'))) { setReminded(true); say(`${who.name} will see your reminder.`); } }}>{reminded ? `${who.name} reminded` : `Remind ${who.name}`}</button>
          : <button className="button" onClick={() => setStatus('done')}>I finished it</button>}
        <button className="button light" aria-expanded={handing} onClick={() => setHanding(!handing)}>{who ? 'Hand over' : 'Ask someone'}</button>
      </div>}
    </div>
  );
}
