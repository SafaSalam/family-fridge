import { removeMember } from '@/lib/family';
import { member } from '@/lib/route';

export const DELETE = member(({ db, me, params }) => removeMember(db, me, params.id));
