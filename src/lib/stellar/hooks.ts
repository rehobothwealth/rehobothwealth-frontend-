'use client';

import { useQuery } from '@tanstack/react-query';
import { CONTRACTS_CONFIGURED, STELLAR_NETWORK } from '@/config/stellar';
import {
  fetchOnChainAssetInfo,
  fetchOnChainUserPositions,
  fetchStrategyListOnChain,
  fetchVaultDetails,
  fetchVaultSummaries,
  type OnChainAssetInfo,
  type OnChainUserVaultPosition,
  type OnChainVaultDetails,
  type OnChainVaultSummary,
  type OnChainStrategyInfo,
} from '@/lib/stellar/onchain';
import { queryKeys } from '@/lib/query/keys';

const ONCHAIN_STALE_TIME = 20_000;

function onChainEnabled(): boolean {
  return Boolean(
    CONTRACTS_CONFIGURED &&
    STELLAR_NETWORK.contracts.vaultFactory &&
    STELLAR_NETWORK.simulationSource,
  );
}

export function useOnChainVaults() {
  return useQuery<OnChainVaultSummary[]>({
    queryKey: [...queryKeys.onChainVaultFactory],
    queryFn: fetchVaultSummaries,
    enabled: onChainEnabled(),
    staleTime: ONCHAIN_STALE_TIME,
    retry: 1,
  });
}

export function useOnChainVaultDetails(vaultId: string | null, userAddress: string | null) {
  return useQuery<OnChainVaultDetails>({
    queryKey: [
      ...queryKeys.onChainVault(vaultId ?? 'invalid'),
      'details',
      userAddress ?? 'anonymous',
    ],
    queryFn: () => fetchVaultDetails(vaultId ?? '', userAddress),
    enabled: Boolean(vaultId) && onChainEnabled(),
    staleTime: ONCHAIN_STALE_TIME,
    retry: 1,
  });
}

export function useOnChainAssetInfo(assetAddress: string | null) {
  return useQuery<OnChainAssetInfo | null>({
    queryKey: [...queryKeys.onChain, 'asset', assetAddress ?? 'none'],
    queryFn: () => fetchOnChainAssetInfo(assetAddress ?? ''),
    enabled: Boolean(
      assetAddress &&
      CONTRACTS_CONFIGURED &&
      STELLAR_NETWORK.contracts.assetRegistry &&
      STELLAR_NETWORK.simulationSource,
    ),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useOnChainUserPositions(userAddress: string | null) {
  return useQuery<OnChainUserVaultPosition[]>({
    queryKey: [...queryKeys.onChain, 'positions', userAddress ?? 'anonymous'],
    queryFn: () => fetchOnChainUserPositions(userAddress ?? ''),
    enabled: Boolean(userAddress) && onChainEnabled(),
    staleTime: ONCHAIN_STALE_TIME,
    retry: 1,
  });
}

export function useOnChainStrategies() {
  return useQuery<OnChainStrategyInfo[]>({
    queryKey: [...queryKeys.onChain, 'strategies'],
    queryFn: fetchStrategyListOnChain,
    enabled: Boolean(
      CONTRACTS_CONFIGURED &&
      STELLAR_NETWORK.contracts.strategyRegistry &&
      STELLAR_NETWORK.simulationSource,
    ),
    staleTime: 60_000,
    retry: 1,
  });
}

export { onChainEnabled };
