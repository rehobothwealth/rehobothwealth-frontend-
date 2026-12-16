import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ConnectWalletView } from '@/features/authentication/components/connect-wallet-view';
import { Spinner } from '@/components/shared/loading';

export const metadata: Metadata = {
  title: 'Connect wallet',
  description:
    'Connect your Freighter wallet and verify ownership to access the RehobothWealth dashboard.',
};

export default function ConnectWalletPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Spinner label="Loading wallet connection…" />
        </div>
      }
    >
      <ConnectWalletView />
    </Suspense>
  );
}
