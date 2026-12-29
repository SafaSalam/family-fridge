'use client';

import { useState } from 'react';
import { EMOTES, THEMES, type Emote, type MagnetKind, type Member, type Theme } from '@/lib/types';
import { EmotePicture, Magnet } from './Magnet';

const LABELS: Partial<Record<MagnetKind | Emote, string>> = { icecream: 'Ice cream', dragonfruit: 'Dragon fruit', ufo: 'UFO' };
const label = (id: MagnetKind | Emote) => LABELS[id] ?? id[0].toUpperCase() + id.slice(1);
const NAMES = Object.keys(THEMES) as Theme[];
const themeOf = (m: MagnetKind | null) => NAMES.find((t) => (THEMES[t] as readonly string[]).includes(m ?? '')) ?? 'Fruit';

/** Magnets by theme. The ones other people have are shown with their name and cannot be picked. */
export function MagnetPicker({ taken = [], value, onPick }: { taken?: Member[]; value: MagnetKind | null; onPick: (m: MagnetKind) => void }) {
  const [theme, setTheme] = useState<Theme>(themeOf(value));
  return (
    <>
      <div className="chips themes" role="group" aria-label="Themes">{NAMES.map((t) => <button key={t} type="button" aria-pressed={theme === t} onClick={() => setTheme(t)}>{t}</button>)}</div>
      <div className="magnets" role="group" aria-label={`${theme} magnets`}>
        {THEMES[theme].map((m) => {
          const owner = taken.find((p) => p.magnet === m);
          return <button key={m} type="button" disabled={!!owner} aria-pressed={value === m} onClick={() => onPick(m)}><Magnet kind={m} size={64} /><span>{owner ? `${owner.name} has it` : label(m)}</span></button>;
        })}
      </div>
    </>
  );
}
export function EmotePicker({ value, onPick }: { value: Emote; onPick: (e: Emote) => void }) {
  return (
    <div className="emotes" role="group" aria-label="Emotes">
      <button type="button" aria-pressed={value === ''} onClick={() => onPick('')}><span className="no-emote" aria-hidden="true" /><span>None</span></button>
      {EMOTES.map((e) => <button key={e} type="button" aria-pressed={value === e} onClick={() => onPick(e)}><EmotePicture emote={e} size={36} /><span>{label(e)}</span></button>)}
    </div>
  );
}
