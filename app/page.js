import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import NoticeForm from './NoticeForm';

export default async function Home() {
  const session = await getSession();
  if (!session) redirect('/login');
  return <NoticeForm user={session.user} />;
}
