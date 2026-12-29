import type { Db } from './db';
import { Problem, id, oneOf, text } from './check';
import { isDay, nextDue } from './dates';
import { relative } from './family';
import { NOTE_COLORS, NOTE_PATTERNS, REPEATS, ROOMS, STATUSES, type Board, type Finished, type Job, type Score, type JobEvent, type Me, type Nudge } from './types';

const FIELDS = `id, title, room, assignee_id AS "assigneeId", created_by AS "createdBy", status, stuck_note AS "stuckNote",
  due_date::text AS "dueDate", repeat, photo IS NOT NULL AS "hasPhoto", created_at AS "createdAt", done_at AS "doneAt", color, pattern`;
const PHOTO_LIMIT = 900_000;

/** Tells a person about a job. Delivery to their phone is decided by the caller. */
export type Tell = (memberId: string, message: { title: string; body: string; url: string }) => Promise<void>;
const quiet: Tell = async () => {};

function due(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (!isDay(value)) throw new Problem(400, 'Pick a real date.');
  return value;
}
function photo(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)) throw new Problem(400, 'That photo could not be read. Try another one.');
  if (value.length > PHOTO_LIMIT) throw new Problem(400, 'That photo is too big. Try a smaller one.');
  return value;
}
const log = (db: Db, jobId: string, me: Me, words: string) =>
  db.query('INSERT INTO events (job_id, member_id, text) VALUES ($1, $2, $3)', [jobId, me.id, words]);

async function nudge(db: Db, me: Me, job: { id: string; title: string }, to: string, kind: Nudge['kind'], tell: Tell) {
  if (to === me.id) return;
  await db.query('INSERT INTO nudges (job_id, to_member, from_member, kind) VALUES ($1, $2, $3, $4)', [job.id, to, me.id, kind]);
  await tell(to, { title: kind === 'asked' ? `${me.name} asked you` : `${me.name} reminded you`, body: job.title, url: `/job/${job.id}` });
}

/** Open jobs, oldest first, then those finished in the last week. */
export function listJobs(db: Db, familyId: string): Promise<Job[]> {
  return db.query<Job>(
    `SELECT ${FIELDS} FROM jobs WHERE family_id = $1 AND (status <> 'done' OR done_at > now() - interval '7 days')
     ORDER BY status = 'done', jobs.created_at, id`, [familyId]);
}
export async function getJob(db: Db, me: Me, jobId: string): Promise<Job> {
  const [job] = await db.query<Job>(`SELECT ${FIELDS} FROM jobs WHERE id = $1 AND family_id = $2`, [id(jobId), me.familyId]);
  if (!job) throw new Problem(404, 'This job is no longer on the fridge.');
  return job;
}
export async function getHistory(db: Db, me: Me, jobId: string): Promise<JobEvent[]> {
  await getJob(db, me, jobId);
  return db.query<JobEvent>(
    `SELECT id::int, member_id AS "memberId", text, created_at AS "createdAt" FROM events WHERE job_id = $1 ORDER BY events.id DESC LIMIT 50`, [jobId]);
}
export async function getPhoto(db: Db, me: Me, jobId: string): Promise<{ type: string; bytes: Buffer }> {
  const [row] = await db.query<{ photo: string | null }>('SELECT photo FROM jobs WHERE id = $1 AND family_id = $2', [id(jobId), me.familyId]);
  if (!row?.photo) throw new Problem(404, 'No photo.');
  const [head, data] = row.photo.split(',');
  return { type: head.slice(5, head.indexOf(';')), bytes: Buffer.from(data, 'base64') };
}

export async function addJob(db: Db, me: Me, input: Record<string, unknown>, tell: Tell = quiet): Promise<Job> {
  const title = text(input.title, 'what needs doing', 80);
  const who = input.assigneeId ? await relative(db, me, input.assigneeId) : null;
  const [job] = await db.query<Job>(
    `INSERT INTO jobs (family_id, title, room, assignee_id, created_by, due_date, repeat, photo, color, pattern)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING ${FIELDS}`,
    [me.familyId, title, oneOf(input.room, ROOMS, 'place'), who?.id ?? null, me.id, due(input.dueDate), oneOf(input.repeat ?? 'none', REPEATS, 'repeat'), photo(input.photo),
      oneOf(input.color ?? '', NOTE_COLORS, 'colour'), oneOf(input.pattern ?? '', NOTE_PATTERNS, 'pattern')]);
  await log(db, job.id, me, !who ? 'added this' : who.id === me.id ? 'added this and took it' : `added this and asked ${who.name}`);
  if (who) await nudge(db, me, job, who.id, 'asked', tell);
  return job;
}

export async function editJob(db: Db, me: Me, jobId: string, input: Record<string, unknown>, tell: Tell = quiet): Promise<Job> {
  const before = await getJob(db, me, jobId);
  const title = text(input.title, 'what needs doing', 80);
  // Left out, the colour and pattern stay as they are.
  const color = 'color' in input ? oneOf(input.color, NOTE_COLORS, 'colour') : before.color;
  const pattern = 'pattern' in input ? oneOf(input.pattern, NOTE_PATTERNS, 'pattern') : before.pattern;
  // photo: left out keeps the current one, null removes it.
  const newPhoto = 'photo' in input;
  await db.query(
    `UPDATE jobs SET title = $2, room = $3, due_date = $4, repeat = $5, photo = CASE WHEN $6::boolean THEN $7 ELSE photo END, color = $8, pattern = $9 WHERE id = $1`,
    [jobId, title, oneOf(input.room, ROOMS, 'place'), due(input.dueDate), oneOf(input.repeat ?? 'none', REPEATS, 'repeat'), newPhoto, newPhoto ? photo(input.photo) : null, color, pattern]);
  await log(db, jobId, me, 'changed the details');
  const next = (input.assigneeId || null) as string | null;
  if (next !== before.assigneeId) await assignJob(db, me, jobId, next, tell);
  return getJob(db, me, jobId);
}

export async function assignJob(db: Db, me: Me, jobId: string, memberId: string | null, tell: Tell = quiet): Promise<Job> {
  const job = await getJob(db, me, jobId);
  const who = memberId ? await relative(db, me, memberId) : null;
  if ((who?.id ?? null) === job.assigneeId) return job;
  await db.query('UPDATE jobs SET assignee_id = $2 WHERE id = $1', [jobId, who?.id ?? null]);
  await log(db, jobId, me, !who ? 'put this back for anyone' : who.id === me.id ? 'took this' : `handed this to ${who.name}`);
  if (who) await nudge(db, me, job, who.id, 'asked', tell);
  return getJob(db, me, jobId);
}

/** "I'll do it". Fails if someone else got there first. */
export async function takeJob(db: Db, me: Me, jobId: string): Promise<Job> {
  await getJob(db, me, jobId);
  const [taken] = await db.query('UPDATE jobs SET assignee_id = $2 WHERE id = $1 AND assignee_id IS NULL RETURNING id', [jobId, me.id]);
  const job = await getJob(db, me, jobId);
  if (!taken) {
    if (job.assigneeId === me.id) return job;
    throw new Problem(409, `${(await relative(db, me, job.assigneeId)).name} already has this one.`);
  }
  await log(db, jobId, me, 'took this');
  return job;
}

export async function setStatus(db: Db, me: Me, jobId: string, input: Record<string, unknown>): Promise<Job> {
  const status = oneOf(input.status, STATUSES, 'status');
  const note = status === 'stuck' && input.note ? text(input.note, 'what is needed', 120) : '';
  const job = await getJob(db, me, jobId);
  if (job.status === status && job.stuckNote === note) return job;
  // Comparing with the old status means two people tapping Done at once only counts once.
  const [changed] = await db.query(
    `UPDATE jobs SET status = $2, stuck_note = $3, done_at = CASE WHEN $2 = 'done' THEN now() END,
       done_by = CASE WHEN $2 = 'done' THEN coalesce(assignee_id, $5::uuid) END WHERE id = $1 AND status = $4 RETURNING id`,
    [jobId, status, note, job.status, me.id]);
  if (!changed) return getJob(db, me, jobId);
  await log(db, jobId, me, { todo: 'moved this back to To do', doing: 'started this', stuck: note ? `is stuck: ${note}` : 'is stuck', done: 'finished this' }[status]);

  if (status === 'done' && job.repeat !== 'none') {
    const today = isDay(input.today) ? input.today : new Date().toISOString().slice(0, 10);
    const [next] = await db.query<{ id: string }>(
      `INSERT INTO jobs (family_id, title, room, assignee_id, created_by, due_date, repeat, photo, color, pattern, previous_id)
       SELECT family_id, title, room, assignee_id, created_by, $2, repeat, photo, color, pattern, id FROM jobs WHERE id = $1 RETURNING id`,
      [jobId, nextDue(job.dueDate, job.repeat, today)]);
    await log(db, next.id, me, 'finished the last one, so this is the next');
  }
  // Undoing Done takes the follow-up down again, unless somebody has already begun it.
  if (job.status === 'done') await db.query(`DELETE FROM jobs WHERE previous_id = $1 AND status = 'todo'`, [jobId]);
  return getJob(db, me, jobId);
}

export async function removeJob(db: Db, me: Me, jobId: string) {
  const { createdBy } = await getJob(db, me, jobId);
  // createdBy is empty once that person has left the family. Someone still has to be able to tidy up.
  if (createdBy && createdBy !== me.id) throw new Problem(403, `Only ${(await relative(db, me, createdBy)).name} can throw this away, because they added it.`);
  await db.query('DELETE FROM jobs WHERE id = $1', [jobId]);
}

/** Who finished how much. Jobs finished before done_by existed count for whoever had them. */
export async function getBoard(db: Db, familyId: string): Promise<Board> {
  const scores = await db.query<Score>(
    `SELECT m.id AS "memberId",
       (count(j.id) FILTER (WHERE j.done_at > now() - interval '7 days'))::int AS week,
       (count(j.id) FILTER (WHERE j.done_at > now() - interval '30 days'))::int AS month,
       count(j.id)::int AS all
     FROM members m LEFT JOIN jobs j ON j.family_id = m.family_id AND j.status = 'done' AND coalesce(j.done_by, j.assignee_id) = m.id
     WHERE m.family_id = $1 GROUP BY m.id ORDER BY m.created_at, m.id`, [familyId]);
  const recent = await db.query<Finished>(
    `SELECT id, title, coalesce(done_by, assignee_id) AS "memberId", done_at AS "doneAt" FROM jobs
     WHERE family_id = $1 AND status = 'done' ORDER BY done_at DESC LIMIT 15`, [familyId]);
  return { scores, recent };
}

export async function remind(db: Db, me: Me, jobId: string, tell: Tell = quiet) {
  const job = await getJob(db, me, jobId);
  if (job.status === 'done') throw new Problem(409, 'This job is already done.');
  if (!job.assigneeId) throw new Problem(409, 'Nobody has this job yet.');
  if (job.assigneeId === me.id) throw new Problem(409, 'This one is yours.');
  const [recent] = await db.query(
    `SELECT 1 FROM nudges WHERE job_id = $1 AND from_member = $2 AND to_member = $3 AND kind = 'reminded' AND created_at > now() - interval '1 hour'`, [jobId, me.id, job.assigneeId]);
  if (recent) throw new Problem(429, 'You reminded them less than an hour ago.');
  await log(db, jobId, me, `reminded ${(await relative(db, me, job.assigneeId)).name}`);
  await nudge(db, me, job, job.assigneeId, 'reminded', tell);
}
/** The latest unread nudge for each job that is still open and still theirs. */
export function listNudges(db: Db, me: Me): Promise<Nudge[]> {
  return db.query<Nudge>(
    `SELECT id, "jobId", title, "fromId", kind FROM (
       SELECT DISTINCT ON (n.job_id) n.id, n.job_id AS "jobId", j.title, n.from_member AS "fromId", n.kind, n.created_at
       FROM nudges n JOIN jobs j ON j.id = n.job_id
       WHERE n.to_member = $1 AND n.seen_at IS NULL AND j.status <> 'done' AND j.assignee_id = $1
       ORDER BY n.job_id, n.created_at DESC) latest
     ORDER BY created_at DESC LIMIT 5`, [me.id]);
}
export async function dismissNudge(db: Db, me: Me, nudgeId: unknown) {
  // Clears every nudge about the same job, so one tap is enough.
  await db.query(
    `UPDATE nudges SET seen_at = now() WHERE to_member = $1 AND seen_at IS NULL AND job_id = (SELECT job_id FROM nudges WHERE id = $2 AND to_member = $1)`, [me.id, id(nudgeId)]);
}
