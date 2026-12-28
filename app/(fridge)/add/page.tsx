import { JobForm } from '@/components/JobForm';
import { BackHeader } from '@/components/Nav';

export default function AddPage() {
  return <div className="screen narrow"><BackHeader title="Add a job" /><JobForm /></div>;
}
