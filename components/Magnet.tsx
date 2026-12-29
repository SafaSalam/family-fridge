import type { Emote, MagnetKind } from '@/lib/types';

/** Phones keep pictures for a month. Raise this whenever one is redrawn, so they fetch it again. */
const PICTURES = 2;

/** A family member's magnet, with their emote in the corner. 'nobody' marks a job no one has taken. */
export function Magnet({ kind, emote = '', size = 48 }: { kind: MagnetKind | 'nobody'; emote?: Emote; size?: number }) {
  if (kind === 'nobody') {
    return (
      <svg className="magnet" aria-hidden="true" width={size} height={size} viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="18" fill="#FFFFFF" stroke="#1D2B4A" strokeWidth="2.5" strokeDasharray="5 5" /><path d="M19.5 19.5c.5-6 9.5-5.5 9 .5-.3 3-4.5 3.5-4.5 7M24 32v.2" fill="none" stroke="#1D2B4A" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <span className="magnet" style={{ width: size, height: size }}>
      <img src={`/magnets/${kind}.webp?v=${PICTURES}`} alt="" width={size} height={size} />
      {emote && <EmotePicture emote={emote} size={Math.round(size * .46)} />}
    </span>
  );
}
export function EmotePicture({ emote, size }: { emote: Exclude<Emote, ''>; size: number }) {
  return <img className="emote" src={`/emotes/${emote}.webp?v=${PICTURES}`} alt="" width={size} height={size} />;
}
