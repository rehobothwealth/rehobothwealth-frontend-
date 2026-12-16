import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STELLAR_NETWORK } from '@/config/stellar';
import { WalletError } from '@/features/wallet/freighter';
import { useWalletStore } from '@/stores/wallet-store';

const VALID_ADDRESS = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

const freighterMock = vi.hoisted(() => ({
  requestWalletAccess: vi.fn(),
  getSilentWallet: vi.fn(),
}));

vi.mock('@/features/wallet/freighter', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/wallet/freighter')>();
  return {
    ...original,
    requestWalletAccess: freighterMock.requestWalletAccess,
    getSilentWallet: freighterMock.getSilentWallet,
  };
});

import {
  applyWalletConnection,
  connectFreighterWallet,
  disconnectFreighterWallet,
  syncFreighterWallet,
} from '@/features/wallet/wallet-service';

describe('wallet service', () => {
  beforeEach(() => {
    useWalletStore.getState().disconnect();
  });

  afterEach(() => {
    freighterMock.requestWalletAccess.mockReset();
    freighterMock.getSilentWallet.mockReset();
  });

  it('connects a wallet only when Freighter uses the active Stellar network', () => {
    const result = applyWalletConnection({
      address: VALID_ADDRESS,
      network: 'TESTNET',
      networkUrl: 'https://horizon-testnet.stellar.org',
      networkPassphrase: STELLAR_NETWORK.networkPassphrase,
      sorobanRpcUrl: null,
    });
    expect(result.ok).toBe(true);
    expect(useWalletStore.getState().status).toBe('connected');
    expect(useWalletStore.getState().address).toBe(VALID_ADDRESS);
  });

  it('flags network mismatch instead of silently connecting the wrong network', () => {
    const result = applyWalletConnection({
      address: VALID_ADDRESS,
      network: 'PUBLIC',
      networkUrl: 'https://horizon.stellar.org',
      networkPassphrase: 'Public Global Stellar Network ; September 2015',
      sorobanRpcUrl: null,
    });
    expect(result.ok).toBe(false);
    expect(result.status).toBe('network_mismatch');
    expect(useWalletStore.getState().status).toBe('network_mismatch');
    expect(result.error).toContain(STELLAR_NETWORK.label);
  });

  it('reports wallet errors when access is rejected', async () => {
    freighterMock.requestWalletAccess.mockRejectedValue(
      new WalletError('User declined access.', 'ACCESS_DENIED'),
    );
    const result = await connectFreighterWallet();
    expect(result.ok).toBe(false);
    expect(result.status).toBe('error');
    expect(result.error).toBe('User declined access.');
    expect(useWalletStore.getState().status).toBe('error');
  });

  it('connects through Freighter and disconnects clearing wallet state', async () => {
    freighterMock.requestWalletAccess.mockResolvedValue({
      address: VALID_ADDRESS,
      network: 'TESTNET',
      networkUrl: 'https://horizon-testnet.stellar.org',
      networkPassphrase: STELLAR_NETWORK.networkPassphrase,
      sorobanRpcUrl: null,
    });
    const result = await connectFreighterWallet();
    expect(result).toMatchObject({ ok: true, status: 'connected', address: VALID_ADDRESS });

    disconnectFreighterWallet();
    expect(useWalletStore.getState().status).toBe('idle');
    expect(useWalletStore.getState().address).toBeNull();
  });

  it('silently syncs an already-authorized wallet and ignores absent ones', async () => {
    freighterMock.getSilentWallet.mockResolvedValueOnce(null);
    await expect(syncFreighterWallet()).resolves.toBeNull();
    expect(useWalletStore.getState().status).toBe('idle');

    freighterMock.getSilentWallet.mockResolvedValueOnce({
      address: VALID_ADDRESS,
      network: 'TESTNET',
      networkUrl: 'https://horizon-testnet.stellar.org',
      networkPassphrase: STELLAR_NETWORK.networkPassphrase,
      sorobanRpcUrl: null,
    });
    const synced = await syncFreighterWallet();
    expect(synced?.address).toBe(VALID_ADDRESS);
    expect(useWalletStore.getState().status).toBe('connected');
  });
});
