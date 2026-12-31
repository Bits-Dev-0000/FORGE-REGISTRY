import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dashboard — Forge Registry',
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <DashboardClient
      user={{
        username: user.username,
        displayName: user.name || null,
        createdAt: user.createdAt.toISOString(),
      }}
    />
  );
}
