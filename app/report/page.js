import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import ReportView from './ReportView';

export default async function ReportPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.user !== 'association') redirect('/'); // only the association can see reports
  return <ReportView />;
}
