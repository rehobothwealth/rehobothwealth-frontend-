import { Asset, BASE_FEE } from '@stellar/stellar-sdk';
import { describe, expect, it } from 'vitest';
import {
  ClassicPaymentError,
  classicPaymentErrorMessage,
  estimateClassicPaymentFeeStroops,
  resolveClassicPaymentAsset,
  sendClassicPayment,
} from '@/features/transactions/classic-payment';
import type { Asset as RegistryAsset } from '@/types/api';

const ISSUER = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

function registryAsset(overrides: Partial<RegistryAsset>): RegistryAsset {
  return {
    id: 'asset-1',
    symbol: 'USDC',
    name: 'USD Coin',
    assetType: 'FIAT_STABLECOIN',
    issuer: ISSUER,
    contractAddress: null,
    network: 'testnet',
    decimals: 7,
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('classic payment asset resolution', () => {
  it('resolves native XLM from the registry', () => {
    const result = resolveClassicPaymentAsset('xlm', [
      registryAsset({ symbol: 'XLM', name: 'Stellar Lumens', assetType: 'NATIVE', issuer: null }),
    ]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.asset.isNative()).toBe(true);
    }
  });

  it('builds a classic credit asset from an active registry issuer', () => {
    const result = resolveClassicPaymentAsset('usdc', [registryAsset({})]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.asset).toBeInstanceOf(Asset);
      expect(result.asset.getCode()).toBe('USDC');
      expect(result.asset.getIssuer()).toBe(ISSUER);
    }
  });

  it('rejects unknown, inactive, or wrong-network assets', () => {
    const missing = resolveClassicPaymentAsset('NOPE', [registryAsset({})]);
    expect(missing.ok).toBe(false);

    const inactive = resolveClassicPaymentAsset('USDC', [registryAsset({ isActive: false })]);
    expect(inactive).toMatchObject({ ok: false });
    if (!inactive.ok) {
      expect(inactive.reason).toMatch(/inactive/);
    }

    const wrongNetwork = resolveClassicPaymentAsset('USDC', [registryAsset({ network: 'public' })]);
    expect(wrongNetwork.ok).toBe(false);
    if (!wrongNetwork.ok) {
      expect(wrongNetwork.reason).toMatch(/connected to/);
    }
  });

  it('rejects Soroban contract tokens without a classic issuer', () => {
    const result = resolveClassicPaymentAsset('TBILL', [
      registryAsset({
        symbol: 'TBILL',
        assetType: 'TOKENIZED_RWA',
        issuer: null,
        contractAddress: 'CA2QS77IM5D72C4KJUGJAOKS7XQYNOPASWKYZPCRCA7675BIBBMX6TUK',
      }),
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toMatch(/Soroban contract token/);
    }
  });

  it('reports the protocol base fee and validates memo length before any network call', async () => {
    expect(estimateClassicPaymentFeeStroops()).toBe(BASE_FEE);

    const longMemo = 'x'.repeat(29);
    await expect(
      sendClassicPayment({
        sourceAddress: ISSUER,
        destination: ISSUER,
        amount: '1',
        asset: Asset.native(),
        memo: longMemo,
      }),
    ).rejects.toBeInstanceOf(ClassicPaymentError);

    await expect(
      sendClassicPayment({
        sourceAddress: ISSUER,
        destination: ISSUER,
        amount: '1',
        asset: Asset.native(),
        memo: longMemo,
      }),
    ).rejects.toThrow(/at most 28 bytes/);
  });

  it('returns friendly messages for known errors and falls back cleanly', () => {
    expect(classicPaymentErrorMessage(new ClassicPaymentError('boom'))).toBe('boom');
    expect(classicPaymentErrorMessage(new Error('plain'))).toBe('plain');
    expect(classicPaymentErrorMessage('weird')).toMatch(/could not be completed/);
  });
});
