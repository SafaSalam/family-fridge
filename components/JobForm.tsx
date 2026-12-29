'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { addDays, localDay, weekendOf } from '@/lib/dates';
import { ROOMS, type Job, type NoteColor, type NotePattern, type Repeat } from '@/lib/types';
import { api } from './api';
import { useFridge } from './Fridge';
import { Icon } from './Icon';
import { Magnet } from './Magnet';
import { noteStyle } from './note';
import { NoteLook } from './NoteLook';
import { PeoplePicker } from './People';
import { shrinkPhoto } from './photo';

type When = 'today' | 'weekend' | 'none' | 'date';
const REPEAT_LABELS: [Repeat, string][] = [['none', 'Just once'], ['week', 'Every week'], ['month', 'Every month']];

function Chips<T extends string>({ options, value, onPick, label }: { options: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void; label: string }) {
  return <div className="chips" role="group" aria-label={label}>{options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)}>{name}</button>)}</div>;
}

export function JobForm({ job }: { job?: Job }) {
  const router = useRouter();
  const { me, members, act, say, person } = useFridge();
  const [title, setTitle] = useState(job?.title ?? '');
  const [who, setWho] = useState<string | null>(job ? job.assigneeId : null);
  const [room, setRoom] = useState<string>(job?.room ?? 'Kitchen');
  const [when, setWhen] = useState<When>(job?.dueDate ? 'date' : 'none');
  const [date, setDate] = useState(job?.dueDate ?? addDays(localDay(), 1));
  const [repeat, setRepeat] = useState<Repeat>(job?.repeat ?? 'none');
  const [color, setColor] = useState<NoteColor>(job?.color ?? '');
  const [pattern, setPattern] = useState<NotePattern>(job?.pattern ?? '');
  // undefined leaves the saved photo alone, null removes it.
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const shown = photo === undefined ? (job?.hasPhoto ? `/api/jobs/${job.id}/photo` : null) : photo;
  const chosen = person(who);
  const today = localDay();
  const dueDate = { today, weekend: weekendOf(today), none: null, date }[when];

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return say('Add what needs doing.');
    setBusy(true);
    const body = { title, room, assigneeId: who, dueDate, repeat, color, pattern, ...(photo !== undefined && { photo }) };
    const ok = await act(() => job ? api(`/jobs/${job.id}`, 'PATCH', { do: 'edit', ...body }) : api('/jobs', 'POST', body));
    if (ok) router.push(job ? `/job/${job.id}` : '/');
    else setBusy(false);
  }

  return (
    <form className="form" onSubmit={save}>
      <div className="form-body">
        <div className="note note-form" style={noteStyle({ color, pattern })}>
          <span className="note-magnet"><Magnet kind={chosen?.magnet ?? 'nobody'} emote={chosen?.emote} size={60} /></span>
          <label htmlFor="title">What needs doing?</label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Fix the loose stair rail" autoComplete="off" />
          {shown && <div className="photo-preview"><img src={shown} alt="Photo of the job" /></div>}
          <div className="row">
            <label className="soft-button file"><Icon name="camera" size={20} />{shown ? 'Change photo' : 'Add a photo'}
              <input type="file" accept="image/*" onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) try { setPhoto(await shrinkPhoto(file)); } catch (error) { say((error as Error).message); }
              }} /></label>
            {shown && <button type="button" className="soft-button" onClick={() => setPhoto(null)}>Remove photo</button>}
          </div>
        </div>
        <section><h2>Who should do it?</h2>
          <PeoplePicker label="Who should do it?" members={members} value={who} onPick={setWho} />
          <p>{!chosen ? 'Everyone sees it until someone takes it.' : chosen.id === me.id ? 'This one goes on your own list.' : `${chosen.name} will see that you asked.`}</p></section>
        <section><h2>Where?</h2><Chips label="Where?" options={ROOMS.map((r) => [r, r] as const)} value={room} onPick={setRoom} /></section>
        <section><h2>By when?</h2><Chips<When> label="By when?" options={[['none', 'No rush'], ['today', 'Today'], ['weekend', 'This weekend'], ['date', 'Pick a date']]} value={when} onPick={setWhen} />
          {when === 'date' && <input className="field" type="date" aria-label="Date" required value={date} min={job ? undefined : today} onChange={(e) => setDate(e.target.value)} />}</section>
        <section><h2>How often?</h2><Chips<Repeat> label="How often?" options={REPEAT_LABELS} value={repeat} onPick={setRepeat} /></section>
        <NoteLook color={color} pattern={pattern} onColor={setColor} onPattern={setPattern} />
      </div>
      <div className="form-foot"><button className="button" disabled={busy}>{job ? 'Save changes' : 'Stick it on the fridge'}</button></div>
    </form>
  );
}
