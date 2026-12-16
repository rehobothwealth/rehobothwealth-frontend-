import { STELLAR_NETWORK } from '@/config/stellar';
import {
  WalletError,
  getSilentWallet,
  requestWalletAccess,
  type ConnectedWallet,
} from '@/features/wallet/freighter';
import { getErrorMessage } from '@/lib/utilities/utils';
import { useWalletStore } from '@/stores/wallet-store';

export interface ConnectWalletResult {
  ok: boolean;
  status: 'connected' | 'network_mismatch' | 'error';
  address?: string;
  error?: string;
}

export function networkMismatchMessage(wallet: ConnectedWallet): string {
  const walletNetwork = wallet.network || wallet.networkPassphrase || 'an unsupported network';
  return `Freighter is connected to ${walletNetwork}, but RehobothWealth requires ${STELLAR_NETWORK.label}. Switch networks in Freighter and try again.`;
}

export function applyWalletConnection(wallet: ConnectedWallet): ConnectWalletResult {
  if (wallet.networkPassphrase !== STELLAR_NETWORK.networkPassphrase) {
    const error = networkMismatchMessage(wallet);
    useWalletStore.getState().setNetworkMismatch({
      address: wallet.address,
      network: wallet.network,
      networkPassphrase: wallet.networkPassphrase,
      error,
    });
    return { ok: false, status: 'network_mismatch', address: wallet.address, error };
  }
  useWalletStore.getState().setConnected({
    address: wallet.address,
    network: wallet.network,
    networkPassphrase: wallet.networkPassphrase,
  });
  return { ok: true, status: 'connected', address: wallet.address };
}

export async function connectFreighterWallet(): Promise<ConnectWalletResult> {
  const store = useWalletStore.getState();
  store.setConnecting();
  try {
    const wallet = await requestWalletAccess();
    return applyWalletConnection(wallet);
  } catch (error) {
    const message = getErrorMessage(
      error,
      error instanceof WalletError ? error.message : 'Could not connect to Freighter.',
    );
    useWalletStore.getState().setError(message);
    return { ok: false, status: 'error', error: message };
  }
}

export async function syncFreighterWallet(): Promise<ConnectedWallet | null> {
  const wallet = await getSilentWallet();
  if (!wallet) {
    return null;
  }
  applyWalletConnection(wallet);
  return wallet;
}

export function disconnectFreighterWallet(): void {
  useWalletStore.getState().disconnect();
}

export function isNetworkMismatch(): boolean {
  return useWalletStore.getState().status === 'network_mismatch';
}
