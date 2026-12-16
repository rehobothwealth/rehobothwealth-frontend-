'use client';

import { useAuth } from '@/features/authentication/auth-gate';
import { useWalletStore } from '@/stores/wallet-store';

export function useWalletConnection() {
  const { session } = useAuth();
  const status = useWalletStore((state) => state.status);
  const connectedAddress = useWalletStore((state) => state.address);
  const walletError = useWalletStore((state) => state.error);
  const sessionWallet = session.wallet;

  const mismatch = Boolean(
    status === 'connected' &&
    connectedAddress &&
    sessionWallet?.address &&
    connectedAddress !== sessionWallet.address,
  );
  const signerAddress =
    status === 'connected' && connectedAddress && !mismatch ? connectedAddress : null;
  const readAddress = signerAddress ?? sessionWallet?.address ?? null;

  return {
    status,
    connectedAddress,
    sessionWallet,
    readAddress,
    signerAddress,
    canSign: Boolean(signerAddress),
    mismatch,
    error: walletError,
  };
}
