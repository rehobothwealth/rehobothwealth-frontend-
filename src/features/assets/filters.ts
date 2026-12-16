import type { Asset } from '@/types/api';

export const ALL_FILTER_VALUE = 'ALL';

export interface AssetFilters {
  search: string;
  type: string;
  active: string;
  network: string;
}

export function collectAssetNetworks(assets: Asset[]): string[] {
  return Array.from(new Set(assets.map((asset) => asset.network))).sort();
}

export function filterAssets(assets: Asset[], filters: AssetFilters): Asset[] {
  const needle = filters.search.trim().toLowerCase();
  return assets.filter((asset) => {
    if (filters.type !== ALL_FILTER_VALUE && asset.assetType !== filters.type) {
      return false;
    }
    if (filters.active === 'ACTIVE' && !asset.isActive) {
      return false;
    }
    if (filters.active === 'INACTIVE' && asset.isActive) {
      return false;
    }
    if (filters.network !== ALL_FILTER_VALUE && asset.network !== filters.network) {
      return false;
    }
    if (needle) {
      return (
        asset.symbol.toLowerCase().includes(needle) ||
        asset.name.toLowerCase().includes(needle) ||
        (asset.issuer ?? '').toLowerCase().includes(needle) ||
        (asset.contractAddress ?? '').toLowerCase().includes(needle)
      );
    }
    return true;
  });
}

export function hasAssetFilters(filters: AssetFilters): boolean {
  return (
    Boolean(filters.search.trim()) ||
    filters.type !== ALL_FILTER_VALUE ||
    filters.active !== ALL_FILTER_VALUE ||
    filters.network !== ALL_FILTER_VALUE
  );
}
