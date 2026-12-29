/** Each name is also a picture in public/magnets. Never rename one: families have them saved. */
export const THEMES = {
  Fruit: ['strawberry', 'avocado', 'blueberry', 'lemon', 'orange', 'cherry', 'kiwi', 'grapes', 'apple', 'watermelon', 'pear', 'mango', 'peach', 'pomegranate', 'dragonfruit', 'lychee'],
  Animals: ['cat', 'dog', 'rabbit', 'fox', 'panda', 'koala', 'tiger', 'lion', 'bear', 'penguin', 'owl', 'frog', 'turtle', 'octopus', 'unicorn', 'elephant'],
  Treats: ['doughnut', 'cupcake', 'icecream', 'cookie', 'pizza', 'burger', 'popcorn', 'cake'],
  Space: ['rocket', 'planet', 'star', 'moon', 'sun', 'alien', 'ufo', 'earth'],
  Garden: ['sunflower', 'cactus', 'tulip', 'mushroom', 'clover', 'blossom', 'rose', 'leaf'],
} as const;
export type Theme = keyof typeof THEMES;
export const MAGNETS = Object.values(THEMES).flat();
/** Moods to stick on a magnet, each a picture in public/emotes. Empty means none. */
export const EMOTES = ['happy', 'love', 'cool', 'silly', 'party', 'wow', 'thinking', 'sleepy', 'tired', 'grumpy', 'shocked', 'sick'] as const;
export type Emote = (typeof EMOTES)[number] | '';
export type MagnetKind = (typeof MAGNETS)[number];
/** Looks for a note. Empty is the classic white paper, and no pattern. */
export const NOTE_COLORS = ['', 'pink', 'peach', 'green', 'mint', 'blue', 'lilac'] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
export const NOTE_PATTERNS = ['', 'lines', 'grid', 'dots', 'stripes', 'hearts', 'stars', 'flowers'] as const;
export type NotePattern = (typeof NOTE_PATTERNS)[number];
export const ROOMS = ['Kitchen', 'Bathroom', 'Bedroom', 'Living room', 'Stairs', 'Outside', 'Other'] as const;
export const STATUSES = ['todo', 'doing', 'stuck', 'done'] as const;
export type Status = (typeof STATUSES)[number];
export const REPEATS = ['none', 'week', 'month'] as const;
export type Repeat = (typeof REPEATS)[number];

export interface Member { id: string; name: string; magnet: MagnetKind; emote: Emote }
export interface Me extends Member { familyId: string }
export interface Job {
  id: string; title: string; room: string; assigneeId: string | null; createdBy: string | null;
  status: Status; stuckNote: string; dueDate: string | null; repeat: Repeat; hasPhoto: boolean;
  createdAt: string; doneAt: string | null; color: NoteColor; pattern: NotePattern;
}
export interface JobEvent { id: number; memberId: string | null; text: string; createdAt: string }
export interface Nudge { id: string; jobId: string; title: string; fromId: string | null; kind: 'asked' | 'reminded' }
export interface Score { memberId: string; week: number; month: number; all: number }
export interface Finished { id: string; title: string; memberId: string | null; doneAt: string }
export interface Board { scores: Score[]; recent: Finished[] }
export interface FridgeState {
  family: { name: string; inviteCode: string; roundup: boolean };
  me: Member; members: Member[]; jobs: Job[]; nudges: Nudge[]; pushKey: string;
}
