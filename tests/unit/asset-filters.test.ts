import { describe, expect, it } from 'vitest';
import {
  ALL_FILTER_VALUE,
  collectAssetNetworks,
  filterAssets,
  hasAssetFilters,
} from '@/features/assets/filters';
import type { Asset } from '@/types/api';

const baseAsset: Asset = {
  id: 'asset-1',
  symbol: 'XLM',
  name: 'Stellar Lumens',
  assetType: 'NATIVE',
  issuer: null,
  contractAddress: null,
  network: 'testnet',
  decimals: 7,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const assets: Asset[] = [
  baseAsset,
  {
    ...baseAsset,
    id: 'asset-2',
    symbol: 'USDC',
    name: 'USD Coin',
    assetType: 'FIAT_STABLECOIN',
    issuer: 'GUSDCISSUER',
    network: 'mainnet',
    isActive: false,
  },
];

const noFilters = {
  search: '',
  type: ALL_FILTER_VALUE,
  active: ALL_FILTER_VALUE,
  network: ALL_FILTER_VALUE,
};

describe('asset registry filters', () => {
  it('collects unique networks in sorted order', () => {
    expect(collectAssetNetworks(assets)).toEqual(['mainnet', 'testnet']);
  });

  it('filters by asset type, active status, network, and issuer search', () => {
    expect(filterAssets(assets, { ...noFilters, type: 'FIAT_STABLECOIN' })).toHaveLength(1);
    expect(filterAssets(assets, { ...noFilters, active: 'ACTIVE' })[0]?.symbol).toBe('XLM');
    expect(filterAssets(assets, { ...noFilters, active: 'INACTIVE' })[0]?.symbol).toBe('USDC');
    expect(filterAssets(assets, { ...noFilters, network: 'testnet' })[0]?.symbol).toBe('XLM');
    expect(filterAssets(assets, { ...noFilters, search: ' gusdc ' })[0]?.symbol).toBe('USDC');
  });

  it('detects whether any filter is active', () => {
    expect(hasAssetFilters(noFilters)).toBe(false);
    expect(hasAssetFilters({ ...noFilters, search: 'xlm' })).toBe(true);
    expect(hasAssetFilters({ ...noFilters, network: 'mainnet' })).toBe(true);
  });
});
