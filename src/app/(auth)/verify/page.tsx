import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Spinner } from '@/components/shared/loading';
import { VerifyView } from '@/features/authentication/components/verify-view';

export const metadata: Metadata = {
  title: 'Verify wallet',
  description: 'Sign a one-time challenge to verify wallet ownership and start a session.',
};

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Spinner label="Preparing wallet verification…" />
        </div>
      }
    >
      <VerifyView />
    </Suspense>
  );
}
