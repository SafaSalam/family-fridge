import type { CSSProperties } from 'react';
import { paper } from '@/lib/dates';
import type { Job, NoteColor, NotePattern } from '@/lib/types';

export const COLORS: Record<NoteColor, { name: string; fill: string }> = {
  '': { name: 'Classic', fill: '#FFFFFF' }, pink: { name: 'Pink', fill: '#FFC9DA' }, peach: { name: 'Peach', fill: '#FFCFAE' }, green: { name: 'Green', fill: '#CBEBB4' },
  mint: { name: 'Mint', fill: '#B5EDD8' }, blue: { name: 'Blue', fill: '#BBDDFB' }, lilac: { name: 'Lilac', fill: '#DDCDFA' },
};

const tile = (size: number, shapes: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" fill="#1D2B4A" fill-opacity=".1">${shapes}</svg>`)}")`;
const HEART = 'M0 5C-9-1-5-8 0-4C5-8 9-1 0 5z';
const STAR = 'M0-7L2-2.300 7-2 3.200 1.300 4.400 6.200 0 3.500-4.400 6.200-3.200 1.300-7-2-2-2.300z';
/** The same shape twice in each tile, so the rows are staggered. */
const scatter = (path: string) => tile(44, `<path transform="translate(11 11) rotate(-12)" d="${path}"/><path transform="translate(33 33) rotate(14)" d="${path}"/>`);
const flower = (x: number, y: number) => [0, 72, 144, 216, 288].map((a) => `<circle cx="${x}" cy="${y - 4.5}" r="3.2" transform="rotate(${a} ${x} ${y})"/>`).join('');

export const PATTERNS: Record<NotePattern, { name: string; image: string }> = {
  '': { name: 'Plain', image: 'none' },
  lines: { name: 'Lines', image: tile(24, '<path d="M0 22.500h24V24H0z"/>') },
  grid: { name: 'Grid', image: tile(20, '<path d="M0 0h20v1.200H0zM0 1.200h1.200V20H0z"/>') },
  dots: { name: 'Dots', image: tile(20, '<circle cx="5" cy="5" r="2.200"/><circle cx="15" cy="15" r="2.200"/>') },
  stripes: { name: 'Stripes', image: tile(24, '<path d="M0 0h12v24H0z" fill-opacity=".07"/>') },
  hearts: { name: 'Hearts', image: scatter(HEART) },
  stars: { name: 'Stars', image: scatter(STAR) },
  flowers: { name: 'Flowers', image: tile(44, flower(11, 11) + flower(33, 33)) },
};

/** Classic paper yellows as it waits. Coloured paper keeps its colour and yellows along the bottom edge. */
export function noteStyle({ color, pattern, createdAt }: Pick<Job, 'color' | 'pattern'> & { createdAt?: string }): CSSProperties {
  const age = createdAt ? paper(createdAt) : '#FFFFFF';
  return {
    backgroundColor: color ? COLORS[color].fill : age,
    backgroundImage: PATTERNS[pattern].image,
    ...(color && age !== '#FFFFFF' && { boxShadow: `inset 0 -8px 0 ${age}, 0 2px 0 var(--edge)` }),
  };
}
