'use client';

import { create } from 'zustand';

export type WalletConnectionStatus =
  'idle' | 'connecting' | 'connected' | 'network_mismatch' | 'error';

interface WalletState {
  status: WalletConnectionStatus;
  address: string | null;
  walletNetwork: string | null;
  walletNetworkPassphrase: string | null;
  error: string | null;
  setConnecting: () => void;
  setConnected: (input: {
    address: string;
    network: string | null;
    networkPassphrase: string | null;
  }) => void;
  setNetworkMismatch: (input: {
    address: string;
    network: string | null;
    networkPassphrase: string | null;
    error: string;
  }) => void;
  setError: (message: string, keepAddress?: boolean) => void;
  disconnect: () => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  status: 'idle',
  address: null,
  walletNetwork: null,
  walletNetworkPassphrase: null,
  error: null,
  setConnecting: () => set({ status: 'connecting', error: null }),
  setConnected: ({ address, network, networkPassphrase }) =>
    set({
      status: 'connected',
      address,
      walletNetwork: network,
      walletNetworkPassphrase: networkPassphrase,
      error: null,
    }),
  setNetworkMismatch: ({ address, network, networkPassphrase, error }) =>
    set({
      status: 'network_mismatch',
      address,
      walletNetwork: network,
      walletNetworkPassphrase: networkPassphrase,
      error,
    }),
  setError: (message, keepAddress = false) =>
    set({
      status: 'error',
      error: message,
      ...(keepAddress ? {} : { address: null, walletNetwork: null, walletNetworkPassphrase: null }),
    }),
  disconnect: () =>
    set({
      status: 'idle',
      address: null,
      walletNetwork: null,
      walletNetworkPassphrase: null,
      error: null,
    }),
}));

export function getWalletState(): WalletState {
  return useWalletStore.getState();
}
