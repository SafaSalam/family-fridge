import type { Emote, MagnetKind, Member } from '@/lib/types';
import { Magnet } from './Magnet';

/** A row of magnets to choose a person from. An empty value means anyone. */
export function PeoplePicker({ members, value, onPick, label }: { members: Member[]; value: string | null | undefined; onPick: (id: string | null) => void; label: string }) {
  const options: { id: string | null; name: string; magnet: MagnetKind | 'nobody'; emote?: Emote }[] = [...members, { id: null, name: 'Anyone', magnet: 'nobody' }];
  return (
    <div className="people" role="group" aria-label={label}>
      {options.map((p) => <button key={p.id ?? 'anyone'} type="button" aria-pressed={value === p.id} onClick={() => onPick(p.id)}><Magnet kind={p.magnet} emote={p.emote} size={42} /><span>{p.name}</span></button>)}
    </div>
  );
}
