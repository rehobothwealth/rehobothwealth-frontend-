import type { ListAssetsParams } from '@/types/api';

export const queryKeys = {
  session: ['session'] as const,
  user: ['user', 'me'] as const,
  wallets: ['wallets'] as const,
  assets: (params: ListAssetsParams = {}) => ['assets', params] as const,
  asset: (id: string) => ['assets', 'detail', id] as const,
  portfolios: ['portfolios'] as const,
  portfolio: (id: string) => ['portfolios', 'detail', id] as const,
  vaultRecords: ['vault-records'] as const,
  vaultRecord: (id: string) => ['vault-records', 'detail', id] as const,
  strategies: (params: { status?: string; category?: string } = {}) =>
    ['strategies', params] as const,
  strategy: (id: string) => ['strategies', 'detail', id] as const,
  transactions: ['transactions'] as const,
  transaction: (id: string) => ['transactions', 'detail', id] as const,
  deposits: ['deposits'] as const,
  deposit: (id: string) => ['deposits', 'detail', id] as const,
  withdrawals: ['withdrawals'] as const,
  withdrawal: (id: string) => ['withdrawals', 'detail', id] as const,
  analyticsOverview: ['analytics', 'overview'] as const,
  analyticsPortfolio: (portfolioId: string) => ['analytics', 'portfolio', portfolioId] as const,
  notifications: ['notifications'] as const,
  notification: (id: string) => ['notifications', 'detail', id] as const,
  onChain: ['stellar', 'onchain'] as const,
  onChainVaultFactory: ['stellar', 'onchain', 'vault-factory'] as const,
  onChainVault: (vaultId: string) => ['stellar', 'onchain', 'vault', vaultId] as const,
  onChainVaultInfo: (vaultId: string) => ['stellar', 'onchain', 'vault', vaultId, 'info'] as const,
  onChainVaultPosition: (vaultId: string, user: string | null) =>
    ['stellar', 'onchain', 'vault', vaultId, 'position', user ?? 'anonymous'] as const,
  onChainClaimable: (vaultId: string, user: string | null) =>
    ['stellar', 'onchain', 'vault', vaultId, 'claimable', user ?? 'anonymous'] as const,
  onChainVaultPause: (vaultId: string) =>
    ['stellar', 'onchain', 'vault', vaultId, 'pause'] as const,
  onChainFeeConfig: ['stellar', 'onchain', 'fee-config'] as const,
  onChainRiskLimits: ['stellar', 'onchain', 'risk-limits'] as const,
  onChainStrategy: (strategyId: number | string) =>
    ['stellar', 'onchain', 'strategy', String(strategyId)] as const,
  health: ['health'] as const,
};
