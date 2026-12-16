import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { AuthGate } from '@/features/authentication/auth-gate';
import { readSessionToken } from '@/lib/api/server';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const token = await readSessionToken();
  if (!token) {
    redirect('/connect-wallet');
  }
  return (
    <AuthGate>
      <DashboardShell>{children}</DashboardShell>
    </AuthGate>
  );
}
