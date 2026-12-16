export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  timestamp: string;
  path: string;
  requestId: string | null;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  error: string;
  message: string | string[];
  details?: unknown;
  timestamp: string;
  path: string;
  requestId: string | null;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type UserRole = 'USER' | 'ADVISOR' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'PENDING' | 'SUSPENDED';

export interface User {
  id: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Wallet {
  id: string;
  userId?: string;
  address: string;
  label: string | null;
  verified: boolean;
  verifiedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface WalletAuthChallenge {
  challengeId: string;
  address: string;
  message: string;
  nonce: string;
  expiresAt: string;
}

export interface WalletOwnershipChallenge {
  challengeId: string;
  walletId: string;
  address: string;
  message: string;
  nonce: string;
  expiresAt: string;
}

export interface WalletLoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: User;
  wallet: Wallet;
}

export type WalletSessionResponse = Omit<WalletLoginResponse, 'accessToken'>;

export interface SessionResponse {
  authenticated: boolean;
  user: User | null;
  wallet: Wallet | null;
}

export type AssetType = 'NATIVE' | 'STELLAR_CREDIT' | 'FIAT_STABLECOIN' | 'TOKENIZED_RWA' | 'OTHER';

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  assetType: AssetType;
  issuer: string | null;
  contractAddress: string | null;
  network: string;
  decimals: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListAssetsParams {
  symbol?: string;
  network?: string;
  assetType?: AssetType;
  isActive?: boolean;
}

export interface Portfolio {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  baseCurrency: string;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioInput {
  name: string;
  description?: string;
  baseCurrency?: string;
}

export type VaultStatus = 'ACTIVE' | 'PAUSED' | 'CLOSED';

export interface VaultRecord {
  id: string;
  userId: string;
  portfolioId: string | null;
  strategyId: string | null;
  name: string;
  description: string | null;
  status: VaultStatus;
  createdAt: string;
  updatedAt: string;
}

export interface VaultRecordInput {
  name: string;
  description?: string;
  portfolioId?: string;
  strategyId?: string;
}

export type StrategyStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED';

export interface Strategy {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  status: StrategyStatus;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType =
  'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER' | 'TRADE' | 'YIELD_CLAIM' | 'FEE' | 'OTHER';

export type TransactionStatus =
  'PENDING' | 'AUTHORIZED' | 'SUBMITTED' | 'CONFIRMED' | 'FAILED' | 'CANCELLED';

export type TransferStatus = TransactionStatus;

export interface RiskLimitSource {
  source: string;
  scope?: string;
  threshold?: string;
}

export interface RiskCheck {
  metric: string;
  window: 'PER_ACTION' | 'DAILY';
  observed: string;
  effectiveLimit: string;
  passed: boolean;
  sources: RiskLimitSource[];
}

export interface RiskDecision {
  decision: 'ALLOW' | 'DENY';
  allowed: boolean;
  reasons: string[];
  checks: RiskCheck[];
  evaluatedAt: string;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  walletId: string | null;
  type: TransactionType;
  status: TransactionStatus;
  amount: string;
  assetSymbol: string;
  stellarTxHash: string | null;
  sourceAccount: string | null;
  destinationAccount: string | null;
  memo: string | null;
  metadata: Record<string, unknown> | null;
  riskDecision: RiskDecision | null;
  authorizedAt: string | null;
  submittedAt: string | null;
  reconciledAt: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: string;
  assetSymbol: string;
  walletId?: string;
  sourceAccount?: string;
  destinationAccount?: string;
  memo?: string;
  metadata?: Record<string, unknown>;
}

export interface DepositRecord {
  id: string;
  userId: string;
  walletId: string;
  vaultId: string | null;
  assetId: string | null;
  amount: string;
  status: TransferStatus;
  stellarTxHash: string | null;
  riskDecision: RiskDecision | null;
  submittedAt: string | null;
  reconciledAt: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalRecord {
  id: string;
  userId: string;
  walletId: string;
  vaultId: string | null;
  assetId: string | null;
  amount: string;
  destinationAddress: string | null;
  status: TransferStatus;
  stellarTxHash: string | null;
  riskDecision: RiskDecision | null;
  authorizedAt: string | null;
  submittedAt: string | null;
  reconciledAt: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export type NotificationStatus = 'PENDING' | 'SENT' | 'READ' | 'FAILED';

export interface NotificationRecord {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  status: NotificationStatus;
  metadata: Record<string, unknown> | null;
  dedupeKey: string | null;
  deliveryAttempts: number;
  deliveredAt: string | null;
  lastDeliveryError: string | null;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LifecycleCounts {
  total: number;
  byStatus: Record<string, number>;
}

export interface ConfirmedNetUnits {
  assetId: string | null;
  symbol: string;
  name: string;
  assetType: AssetType | null;
  network: string | null;
  decimals: number | null;
  confirmedDeposits: string;
  confirmedWithdrawals: string;
  netUnits: string;
}

export interface AnalyticsOverview {
  generatedAt: string;
  scope: 'USER';
  lifecycle: {
    deposits: LifecycleCounts;
    withdrawals: LifecycleCounts;
    transactions: {
      total: number;
      byStatus: Record<string, number>;
      byType: Record<string, number>;
    };
  };
  confirmedNetUnits: ConfirmedNetUnits[];
  limitations: string[];
}

export interface PortfolioAnalytics {
  generatedAt: string;
  portfolio: Portfolio;
  vaults: {
    total: number;
    byStatus: Record<string, number>;
    linkedStrategyCount: number;
  };
  lifecycle: {
    deposits: LifecycleCounts;
    withdrawals: LifecycleCounts;
  };
  confirmedNetUnits: ConfirmedNetUnits[];
  limitations: string[];
}

export interface HealthResponse {
  status: string;
  checks?: Record<string, unknown>;
  info?: Record<string, unknown>;
}

export type TransactionCreateInput = CreateTransactionInput;

export interface CreateDepositInput {
  walletId: string;
  assetId: string;
  amount: string;
  vaultId?: string;
}

export interface CreateWithdrawalInput {
  walletId: string;
  assetId: string;
  amount: string;
  destinationAddress: string;
  vaultId?: string;
}

export interface VaultRecordUpdateInput {
  name?: string;
  description?: string;
  portfolioId?: string | null;
  strategyId?: string | null;
  status?: VaultStatus;
}

export interface ClassicPaymentInput {
  destination: string;
  amount: string;
  assetSymbol: string;
  memo?: string;
}
