'use client';

import { useParams } from 'next/navigation';
import { useFridge } from '@/components/Fridge';
import { JobForm } from '@/components/JobForm';
import { BackHeader } from '@/components/Nav';

export default function EditPage() {
  const { id } = useParams<{ id: string }>();
  const job = useFridge().jobs.find((j) => j.id === id);
  return <div className="screen narrow"><BackHeader title="Change this job" href={`/job/${id}`} />{job ? <JobForm job={job} /> : <p className="empty">This job is no longer on the fridge.</p>}</div>;
}
