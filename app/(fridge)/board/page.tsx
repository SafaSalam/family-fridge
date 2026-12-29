'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/components/api';
import { useFridge } from '@/components/Fridge';
import { Magnet } from '@/components/Magnet';
import { Nav } from '@/components/Nav';
import { agoLabel, localDay, waitLabel } from '@/lib/dates';
import type { Board, Member } from '@/lib/types';

const SPANS = [['week', 'Last 7 days'], ['month', 'Last 30 days'], ['all', 'All time']] as const;

/** Highest first. People with the same number share a place. */
function ranked(rows: { member: Member; count: number; note?: string }[]) {
  const sorted = [...rows].sort((a, b) => b.count - a.count);
  return sorted.map((row) => ({ ...row, place: sorted.findIndex((r) => r.count === row.count) + 1 }));
}
function Ranking({ rows, unit }: { rows: ReturnType<typeof ranked>; unit: string }) {
  const { me } = useFridge();
  const top = rows[0]?.count || 1;
  return (
    <ol className="ranking">{rows.map(({ member, count, note, place }) => (
      <li key={member.id} className={place === 1 && count ? 'first' : ''}>
        <span className="place">{count ? place : ''}</span><Magnet kind={member.magnet} emote={member.emote} size={46} />
        <div><strong>{member.name}{member.id === me.id && ' (you)'}</strong><span className="bar" aria-hidden="true"><span style={{ width: `${(count / top) * 100}%` }} /></span>{note && <small>{note}</small>}</div>
        <span className="score">{count}<span className="visually-hidden"> {unit}</span></span>
      </li>
    ))}</ol>
  );
}

export default function BoardPage() {
  const { members, jobs, person } = useFridge();
  const [tab, setTab] = useState<'finished' | 'assigned'>('finished');
  const [span, setSpan] = useState<(typeof SPANS)[number][0]>('week');
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState('');
  // The shared list refreshes on its own, so follow it to stay current.
  useEffect(() => { api<Board>('/board').then((b) => { setBoard(b); setError(''); }, (e) => setError(e.message)); }, [jobs]);

  const today = localDay();
  const open = jobs.filter((j) => j.status !== 'done' && j.assigneeId);
  const assigned = ranked(members.map((member) => {
    const theirs = open.filter((j) => j.assigneeId === member.id);
    const late = theirs.filter((j) => j.dueDate && j.dueDate < today).length;
    return { member, count: theirs.length, note: late ? `${late} late` : undefined };
  }));
  const finished = board && ranked(members.map((member) => ({ member, count: board.scores.find((s) => s.memberId === member.id)?.[span] ?? 0 })));

  return (
    <div className="screen">
      <header className="top"><div><h1>Leaderboard</h1></div><p>{tab === 'finished' ? 'Who finished the most jobs.' : 'Who has the most jobs to do right now.'}</p></header>
      <main className="body narrow-body">
        <div className="steps two" role="group" aria-label="Show">
          <button aria-pressed={tab === 'finished'} onClick={() => setTab('finished')}>Finished</button>
          <button aria-pressed={tab === 'assigned'} onClick={() => setTab('assigned')}>Assigned</button>
        </div>
        {tab === 'finished' ? <>
          <div className="chips" role="group" aria-label="Time">{SPANS.map(([id, name]) => <button key={id} aria-pressed={span === id} onClick={() => setSpan(id)}>{name}</button>)}</div>
          {!board || !finished ? <p role="status">{error || 'Counting…'}</p> : <>
            <Ranking rows={finished} unit="finished" />
            <section><h2 className="big">Just finished</h2>
              {board.recent.length ? <ul className="list">{board.recent.map((j) => <li key={j.id}><Link href={`/job/${j.id}`}><strong>{j.title}</strong><span>{person(j.memberId)?.name ?? 'Someone'}, {agoLabel(j.doneAt).toLowerCase()}</span></Link></li>)}</ul>
                : <p>Nothing yet. The first finished job takes the lead.</p>}</section></>}
        </> : <>
          <Ranking rows={assigned} unit="assigned" />
          <section><h2 className="big">Still to do</h2>
            {open.length ? <ul className="list">{open.map((j) => <li key={j.id}><Link href={`/job/${j.id}`}><strong>{j.title}</strong><span>{person(j.assigneeId)?.name}, {waitLabel(j).toLowerCase()}</span></Link></li>)}</ul>
              : <p>Nobody has a job right now.</p>}</section></>}
      </main>
      <Nav on="/board" />
    </div>
  );
}
