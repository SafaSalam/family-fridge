import { NOTE_COLORS, NOTE_PATTERNS, type NoteColor, type NotePattern } from '@/lib/types';
import { COLORS, PATTERNS, noteStyle } from './note';

/** Colour and pattern swatches. Patterns are drawn on the chosen colour. */
export function NoteLook({ color, pattern, onColor, onPattern }: { color: NoteColor; pattern: NotePattern; onColor: (c: NoteColor) => void; onPattern: (p: NotePattern) => void }) {
  return (
    <>
      <section><h2>What colour is the note?</h2>
        <div className="swatches" role="group" aria-label="Note colour">{NOTE_COLORS.map((c) => <button key={c} type="button" aria-pressed={color === c} onClick={() => onColor(c)}><span className="swatch" style={noteStyle({ color: c, pattern: '' })} /><span>{COLORS[c].name}</span></button>)}</div>
        <p>{color ? 'It gets a yellow edge the longer it waits.' : 'It turns yellow the longer it waits.'}</p></section>
      <section><h2>And the pattern?</h2>
        <div className="swatches" role="group" aria-label="Note pattern">{NOTE_PATTERNS.map((p) => <button key={p} type="button" aria-pressed={pattern === p} onClick={() => onPattern(p)}><span className="swatch" style={noteStyle({ color, pattern: p })} /><span>{PATTERNS[p].name}</span></button>)}</div></section>
    </>
  );
}
