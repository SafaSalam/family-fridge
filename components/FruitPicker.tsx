import { MAGNETS, type MagnetKind, type Member } from '@/lib/types';
import { Magnet } from './Magnet';

export function FruitPicker({ taken = [], value, onPick }: { taken?: Member[]; value: MagnetKind | null; onPick: (m: MagnetKind) => void }) {
  return (
    <div className="fruits" role="group" aria-label="Magnets">
      {MAGNETS.filter((m) => !taken.some((t) => t.magnet === m)).map((m) => (
        <button key={m} type="button" aria-pressed={value === m} onClick={() => onPick(m)}><Magnet kind={m} size={64} /><span>{m[0].toUpperCase() + m.slice(1)}</span></button>
      ))}
    </div>
  );
}
