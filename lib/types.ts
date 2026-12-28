export const MAGNETS = ['strawberry', 'avocado', 'blueberry', 'lemon', 'orange', 'cherry', 'kiwi', 'grapes'] as const;
export type MagnetKind = (typeof MAGNETS)[number];
export const ROOMS = ['Kitchen', 'Bathroom', 'Bedroom', 'Living room', 'Stairs', 'Outside', 'Other'] as const;
export const STATUSES = ['todo', 'doing', 'stuck', 'done'] as const;
export type Status = (typeof STATUSES)[number];
export const REPEATS = ['none', 'week', 'month'] as const;
export type Repeat = (typeof REPEATS)[number];

export interface Member { id: string; name: string; magnet: MagnetKind }
export interface Me extends Member { familyId: string }
export interface Job {
  id: string; title: string; room: string; assigneeId: string | null; createdBy: string | null;
  status: Status; stuckNote: string; dueDate: string | null; repeat: Repeat; hasPhoto: boolean;
  createdAt: string; doneAt: string | null;
}
export interface JobEvent { id: number; memberId: string | null; text: string; createdAt: string }
export interface Nudge { id: string; jobId: string; title: string; fromId: string | null; kind: 'asked' | 'reminded' }
export interface FridgeState {
  family: { name: string; inviteCode: string; roundup: boolean };
  me: Member; members: Member[]; jobs: Job[]; nudges: Nudge[]; pushKey: string | null;
}
