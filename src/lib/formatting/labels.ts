import type { AssetType, NotificationStatus, TransactionType } from '@/types/api';

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  NATIVE: 'Native',
  STELLAR_CREDIT: 'Stellar credit',
  FIAT_STABLECOIN: 'Fiat stablecoin',
  TOKENIZED_RWA: 'Tokenized RWA',
  OTHER: 'Other',
};

export const NETWORK_LABELS: Record<string, string> = {
  stellar: 'Stellar',
  testnet: 'Stellar Testnet',
  mainnet: 'Stellar Mainnet',
  public: 'Stellar Mainnet',
  futurenet: 'Stellar Futurenet',
};

export function networkLabel(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  return NETWORK_LABELS[value.toLowerCase()] ?? value;
}

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  DEPOSIT: 'Deposit',
  WITHDRAWAL: 'Withdrawal',
  TRANSFER: 'Transfer',
  TRADE: 'Trade',
  YIELD_CLAIM: 'Yield claim',
  FEE: 'Fee',
  OTHER: 'Other',
};

export function transactionTypeLabel(value: string): string {
  return (
    TRANSACTION_TYPE_LABELS[value as TransactionType] ?? value.replaceAll('_', ' ').toLowerCase()
  );
}

export const NOTIFICATION_STATUS_LABELS: Record<NotificationStatus, string> = {
  PENDING: 'Queued',
  SENT: 'Unread',
  READ: 'Read',
  FAILED: 'Delivery failed',
};

export const STRATEGY_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  ARCHIVED: 'Archived',
};
