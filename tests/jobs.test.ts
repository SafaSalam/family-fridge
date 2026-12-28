import { expect, it, vi } from 'vitest';
import { addJob, assignJob, dismissNudge, editJob, getHistory, getPhoto, listJobs, listNudges, remind, removeJob, setStatus, takeJob } from '@/lib/jobs';
import { household, stranger } from './helpers';

const tap = { title: 'Fix the tap', room: 'Kitchen' };

it('adds a job, tells the person asked, and keeps a history', async () => {
  const { db, mum, dad } = await household();
  const tell = vi.fn(async () => {});
  const job = await addJob(db, mum, { ...tap, assigneeId: dad.id, dueDate: '2027-01-03' }, tell);
  expect(job).toMatchObject({ title: 'Fix the tap', assigneeId: dad.id, status: 'todo', dueDate: '2027-01-03', hasPhoto: false });
  expect(tell).toHaveBeenCalledWith(dad.id, { title: 'Mum asked you', body: 'Fix the tap', url: `/job/${job.id}` });
  await setStatus(db, dad, job.id, { status: 'stuck', note: 'Need a washer' });
  expect((await getHistory(db, mum, job.id)).map((e) => e.text)).toEqual(['is stuck: Need a washer', 'added this and asked Dad']);
});
it('lets only the first person take a free job', async () => {
  const { db, mum, dad } = await household();
  const job = await addJob(db, mum, tap);
  await takeJob(db, dad, job.id);
  await expect(takeJob(db, mum, job.id)).rejects.toThrow('Dad already has this one');
});
it('puts up the next repeating job once, and takes it down on undo', async () => {
  const { db, mum } = await household();
  const job = await addJob(db, mum, { ...tap, repeat: 'week', dueDate: '2026-12-28' });
  const done = { status: 'done', today: '2026-12-28' };
  await Promise.all([setStatus(db, mum, job.id, done), setStatus(db, mum, job.id, done)]);
  const open = (await listJobs(db, mum.familyId)).filter((j) => j.status !== 'done');
  expect(open.map((j) => j.dueDate)).toEqual(['2027-01-04']);
  await setStatus(db, mum, job.id, { status: 'todo' });
  expect((await listJobs(db, mum.familyId)).map((j) => j.id)).toEqual([job.id]);
});
it('reminds once an hour, and one tap clears it', async () => {
  const { db, mum, dad } = await household();
  const job = await addJob(db, mum, { ...tap, assigneeId: dad.id });
  await remind(db, mum, job.id);
  await expect(remind(db, mum, job.id)).rejects.toThrow('less than an hour');
  await expect(remind(db, dad, job.id)).rejects.toThrow('yours');
  const nudges = await listNudges(db, dad);
  expect(nudges.map((n) => n.kind)).toEqual(['reminded', 'asked']);
  await dismissNudge(db, dad, nudges[0].id);
  expect(await listNudges(db, dad)).toEqual([]);
});
it('edits details and keeps the photo unless it is replaced', async () => {
  const { db, mum, dad } = await household();
  const job = await addJob(db, mum, { ...tap, photo: 'data:image/png;base64,aGk=' });
  const after = await editJob(db, mum, job.id, { title: 'Fix the shower', room: 'Bathroom', assigneeId: dad.id });
  expect(after).toMatchObject({ title: 'Fix the shower', room: 'Bathroom', assigneeId: dad.id, hasPhoto: true });
  expect((await getPhoto(db, dad, job.id)).bytes.toString()).toBe('hi');
  expect((await editJob(db, mum, job.id, { ...tap, assigneeId: dad.id, photo: null })).hasPhoto).toBe(false);
});
it('keeps other families out', async () => {
  const { db, mum } = await household();
  const other = await stranger(db);
  const job = await addJob(db, mum, { ...tap, photo: 'data:image/png;base64,aGk=' });
  for (const attempt of [
    () => getHistory(db, other, job.id), () => getPhoto(db, other, job.id), () => takeJob(db, other, job.id),
    () => setStatus(db, other, job.id, { status: 'done' }), () => editJob(db, other, job.id, tap), () => removeJob(db, other, job.id),
    () => assignJob(db, mum, job.id, other.id), () => addJob(db, mum, { ...tap, assigneeId: other.id }),
  ]) await expect(attempt()).rejects.toMatchObject({ status: 404 });
  expect(await listJobs(db, other.familyId)).toEqual([]);
});
it('refuses bad input', async () => {
  const { db, mum } = await household();
  await expect(addJob(db, mum, { room: 'Kitchen' })).rejects.toThrow('Add what needs doing');
  await expect(addJob(db, mum, { ...tap, dueDate: '2026-02-31' })).rejects.toThrow('real date');
  await expect(addJob(db, mum, { ...tap, photo: 'data:image/svg+xml;base64,aGk=' })).rejects.toThrow('could not be read');
  await expect(setStatus(db, mum, 'nope', { status: 'done' })).rejects.toMatchObject({ status: 404 });
});
