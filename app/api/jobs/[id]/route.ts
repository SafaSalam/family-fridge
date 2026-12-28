import { Problem } from '@/lib/check';
import { assignJob, editJob, getHistory, getJob, removeJob, setStatus, takeJob } from '@/lib/jobs';
import { phoneTeller } from '@/lib/push';
import { member } from '@/lib/route';

export const GET = member(async ({ db, me, params }) => ({ job: await getJob(db, me, params.id), history: await getHistory(db, me, params.id) }));
export const PATCH = member(({ db, me, params, body }) => {
  switch (body.do) {
    case 'take': return takeJob(db, me, params.id);
    case 'assign': return assignJob(db, me, params.id, body.assigneeId ? String(body.assigneeId) : null, phoneTeller(db));
    case 'status': return setStatus(db, me, params.id, body);
    case 'edit': return editJob(db, me, params.id, body, phoneTeller(db));
    default: throw new Problem(400, 'Unknown change.');
  }
});
export const DELETE = member(({ db, me, params }) => removeJob(db, me, params.id));
