import { apiDelete, apiGet, apiPatch, apiPost, buildQueryString } from '@/lib/api/client';
import type {
  AnalyticsOverview,
  Asset,
  DepositRecord,
  ListAssetsParams,
  NotificationRecord,
  Portfolio,
  PortfolioAnalytics,
  PortfolioInput,
  Strategy,
  TransactionRecord,
  User,
  VaultRecord,
  VaultRecordInput,
  Wallet,
  WalletAuthChallenge,
  WalletOwnershipChallenge,
  WalletSessionResponse,
  WithdrawalRecord,
} from '@/types/api';
import type {
  ClassicPaymentInput,
  CreateDepositInput,
  CreateWithdrawalInput,
  TransactionCreateInput,
  VaultRecordUpdateInput,
} from '@/types/api';

export const usersApi = {
  me: () => apiGet<User>('/users/me'),
};

export const authApi = {
  walletChallenge: (address: string) =>
    apiPost<WalletAuthChallenge>(
      '/api/auth/wallet/challenge',
      { address },
      { skipSessionExpiryEvent: true },
    ),
  walletLogin: (input: {
    address: string;
    challengeId: string;
    signature: string;
    displayName?: string;
  }) =>
    apiPost<WalletSessionResponse>('/api/auth/wallet/login', input, {
      skipSessionExpiryEvent: true,
    }),
  logout: () =>
    apiPost<{ loggedOut: boolean }>('/api/auth/logout', {}, { skipSessionExpiryEvent: true }),
};

export const walletsApi = {
  list: () => apiGet<Wallet[]>('/wallets'),
  get: (id: string) => apiGet<Wallet>(`/wallets/${encodeURIComponent(id)}`),
  register: (input: { address: string; label?: string }) => apiPost<Wallet>('/wallets', input),
  createOwnershipChallenge: (id: string) =>
    apiPost<WalletOwnershipChallenge>(`/wallets/${encodeURIComponent(id)}/challenge`, {}),
  verifyOwnership: (id: string, input: { challengeId: string; signature: string }) =>
    apiPost<Wallet>(`/wallets/${encodeURIComponent(id)}/verify`, input),
};

export const assetsApi = {
  list: (params: ListAssetsParams = {}, signal?: AbortSignal) =>
    apiGet<Asset[]>(`/assets${buildQueryString({ ...params })}`, { signal }),
  get: (id: string) => apiGet<Asset>(`/assets/${encodeURIComponent(id)}`),
};

export const portfoliosApi = {
  list: (signal?: AbortSignal) => apiGet<Portfolio[]>('/portfolios', { signal }),
  get: (id: string) => apiGet<Portfolio>(`/portfolios/${encodeURIComponent(id)}`),
  create: (input: PortfolioInput) => apiPost<Portfolio>('/portfolios', input),
  update: (id: string, input: Partial<PortfolioInput>) =>
    apiPatch<Portfolio>(`/portfolios/${encodeURIComponent(id)}`, input),
  remove: (id: string) => apiDelete<void>(`/portfolios/${encodeURIComponent(id)}`),
};

export const vaultRecordsApi = {
  list: (signal?: AbortSignal) => apiGet<VaultRecord[]>('/vaults', { signal }),
  get: (id: string) => apiGet<VaultRecord>(`/vaults/${encodeURIComponent(id)}`),
  create: (input: VaultRecordInput) => apiPost<VaultRecord>('/vaults', input),
  update: (id: string, input: VaultRecordUpdateInput) =>
    apiPatch<VaultRecord>(`/vaults/${encodeURIComponent(id)}`, input),
  remove: (id: string) => apiDelete<void>(`/vaults/${encodeURIComponent(id)}`),
};

export const strategiesApi = {
  list: (params: { status?: string; category?: string } = {}, signal?: AbortSignal) =>
    apiGet<Strategy[]>(`/strategies${buildQueryString(params)}`, { signal }),
  get: (id: string) => apiGet<Strategy>(`/strategies/${encodeURIComponent(id)}`),
};

export const transactionsApi = {
  list: (signal?: AbortSignal) => apiGet<TransactionRecord[]>('/transactions', { signal }),
  get: (id: string) => apiGet<TransactionRecord>(`/transactions/${encodeURIComponent(id)}`),
  create: (input: TransactionCreateInput) => apiPost<TransactionRecord>('/transactions', input),
  update: (id: string, input: Partial<TransactionCreateInput>) =>
    apiPatch<TransactionRecord>(`/transactions/${encodeURIComponent(id)}`, input),
  remove: (id: string) => apiDelete<void>(`/transactions/${encodeURIComponent(id)}`),
  authorize: (id: string) =>
    apiPost<TransactionRecord>(`/transactions/${encodeURIComponent(id)}/authorize`, {
      confirm: true,
    }),
  submit: (id: string, stellarTxHash: string) =>
    apiPost<TransactionRecord>(`/transactions/${encodeURIComponent(id)}/submit`, { stellarTxHash }),
  reconcile: (id: string) =>
    apiPost<TransactionRecord>(`/transactions/${encodeURIComponent(id)}/reconcile`, {}),
  cancel: (id: string) =>
    apiPost<TransactionRecord>(`/transactions/${encodeURIComponent(id)}/cancel`, {}),
};

export const depositsApi = {
  list: (signal?: AbortSignal) => apiGet<DepositRecord[]>('/deposits', { signal }),
  get: (id: string) => apiGet<DepositRecord>(`/deposits/${encodeURIComponent(id)}`),
  create: (input: CreateDepositInput) => apiPost<DepositRecord>('/deposits', input),
  submit: (id: string, stellarTxHash: string) =>
    apiPost<DepositRecord>(`/deposits/${encodeURIComponent(id)}/submit`, { stellarTxHash }),
  reconcile: (id: string) =>
    apiPost<DepositRecord>(`/deposits/${encodeURIComponent(id)}/reconcile`, {}),
  cancel: (id: string) => apiPost<DepositRecord>(`/deposits/${encodeURIComponent(id)}/cancel`, {}),
};

export const withdrawalsApi = {
  list: (signal?: AbortSignal) => apiGet<WithdrawalRecord[]>('/withdrawals', { signal }),
  get: (id: string) => apiGet<WithdrawalRecord>(`/withdrawals/${encodeURIComponent(id)}`),
  create: (input: CreateWithdrawalInput) => apiPost<WithdrawalRecord>('/withdrawals', input),
  authorize: (id: string) =>
    apiPost<WithdrawalRecord>(`/withdrawals/${encodeURIComponent(id)}/authorize`, {
      confirm: true,
    }),
  submit: (id: string, stellarTxHash: string) =>
    apiPost<WithdrawalRecord>(`/withdrawals/${encodeURIComponent(id)}/submit`, { stellarTxHash }),
  reconcile: (id: string) =>
    apiPost<WithdrawalRecord>(`/withdrawals/${encodeURIComponent(id)}/reconcile`, {}),
  cancel: (id: string) =>
    apiPost<WithdrawalRecord>(`/withdrawals/${encodeURIComponent(id)}/cancel`, {}),
};

export const analyticsApi = {
  overview: (signal?: AbortSignal) => apiGet<AnalyticsOverview>('/analytics/overview', { signal }),
  portfolio: (portfolioId: string, signal?: AbortSignal) =>
    apiGet<PortfolioAnalytics>(`/analytics/portfolios/${encodeURIComponent(portfolioId)}`, {
      signal,
    }),
};

export const notificationsApi = {
  list: (signal?: AbortSignal) => apiGet<NotificationRecord[]>('/notifications', { signal }),
  get: (id: string) => apiGet<NotificationRecord>(`/notifications/${encodeURIComponent(id)}`),
  markRead: (id: string) =>
    apiPost<NotificationRecord>(`/notifications/${encodeURIComponent(id)}/read`, {}),
};

export type { ClassicPaymentInput };
