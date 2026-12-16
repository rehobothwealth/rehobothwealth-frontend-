import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from '@stellar/stellar-sdk';
import { CONTRACTS_CONFIGURED, STELLAR_NETWORK, type StellarContractIds } from '@/config/stellar';
import { STELLAR_CONTRACT_ID_REGEX } from '@/lib/validation/schemas';
import { OnChainError, toOnChainError } from '@/lib/stellar/errors';

export const SHARE_PRICE_SCALE = 1_000_000_000_000n;
export const BPS_DENOMINATOR = 10_000;

export interface OnChainAssetInfo {
  asset: string;
  symbol: string;
  decimals: number;
  enabled: boolean;
}

export interface OnChainFeeConfig {
  managementFeeBps: number;
  performanceFeeBps: number;
  feeRecipient: string;
}

export interface OnChainRiskLimits {
  maxSingleDeposit: bigint;
  maxUserDeposit: bigint;
  maxVaultTotalAssets: bigint;
  maxSingleWithdrawal: bigint;
  maxSingleAllocation: bigint;
  maxStrategyExposureBps: number;
  maxTotalExposureBps: number;
  maxSlippageBps: number;
}

export interface OnChainStrategyInfo {
  id: number;
  name: string;
  adapter: string;
  asset: string;
  maxAllocationBps: number;
  active: boolean;
  createdAt: number;
}

export interface OnChainVaultRecord {
  vault: string;
  shareToken: string;
  asset: string;
  name: string;
  symbol: string;
  active: boolean;
  createdAt: number;
}

export interface OnChainVaultInfo {
  vault: string;
  factory: string;
  asset: string;
  shareToken: string;
  totalAssets: bigint;
  idleAssets: bigint;
  totalDeployed: bigint;
  totalShares: bigint;
  sharePrice: bigint;
  highWaterMark: bigint;
  lastFeeAccrual: number;
  active: boolean;
  strategyCount: number;
}

export interface OnChainRewardPool {
  vault: string;
  shareToken: string;
  rewardAsset: string;
  rewardRate: bigint;
  rewardPerShare: bigint;
  totalShares: bigint;
  lastUpdate: number;
  periodEnd: number;
  totalFunded: bigint;
  totalAccrued: bigint;
  totalDistributed: bigint;
}

export interface OnChainWithdrawalResult {
  sharesBurned: bigint;
  assetsOut: bigint;
}

export interface OnChainVaultSummary {
  record: OnChainVaultRecord;
  info: OnChainVaultInfo | null;
  assetInfo: OnChainAssetInfo | null;
  depositPaused: boolean | null;
  vaultPaused: boolean | null;
  infoError: string | null;
}

export interface OnChainVaultStrategyPosition {
  strategyId: number;
  position: bigint;
  info: OnChainStrategyInfo | null;
}

export interface OnChainVaultDetails {
  record: OnChainVaultRecord;
  info: OnChainVaultInfo;
  assetInfo: OnChainAssetInfo | null;
  assetDecimals: number;
  rawAssetSymbol: string | null;
  shareSymbol: string | null;
  shareDecimals: number;
  depositPaused: boolean;
  vaultPaused: boolean;
  feeConfig: OnChainFeeConfig | null;
  riskLimits: OnChainRiskLimits | null;
  rewardPool: OnChainRewardPool | null;
  rewardAssetSymbol: string | null;
  rewardAssetDecimals: number;
  claimable: bigint;
  userShares: bigint | null;
  userPosition: bigint | null;
  assetBalance: bigint | null;
  strategies: OnChainVaultStrategyPosition[];
}

export interface PreparedOnChainAction {
  preparedXdr: string;
  estimatedFeeStroops: string;
  returnValue: unknown;
}

function getRpcServer(): rpc.Server {
  return new rpc.Server(STELLAR_NETWORK.rpcUrl);
}

function getContractId(name: keyof StellarContractIds): string {
  const id = STELLAR_NETWORK.contracts[name];
  if (!id) {
    throw new OnChainError(
      `The ${name} contract ID is not configured for ${STELLAR_NETWORK.label}.`,
    );
  }
  return id;
}

export function isConfiguredContractId(value: string): boolean {
  return STELLAR_CONTRACT_ID_REGEX.test(value);
}

let cachedReadAccount: { address: string; account: Account; fetchedAt: number } | null = null;

async function getReadOnlySourceAccount(server: rpc.Server): Promise<Account> {
  const source = STELLAR_NETWORK.simulationSource;
  if (!source) {
    throw new OnChainError(
      `No read-only simulation source is configured for ${STELLAR_NETWORK.label}.`,
    );
  }
  if (
    cachedReadAccount &&
    cachedReadAccount.address === source &&
    Date.now() - cachedReadAccount.fetchedAt < 60_000
  ) {
    return cachedReadAccount.account;
  }
  try {
    const account = await server.getAccount(source);
    cachedReadAccount = { address: source, account, fetchedAt: Date.now() };
    return account;
  } catch (error) {
    throw toOnChainError(error, { method: 'getAccount' });
  }
}

async function buildInvocationTransaction(
  server: rpc.Server,
  account: Account,
  contractId: string,
  method: string,
  args: xdr.ScVal[],
  timeoutSeconds = 30,
) {
  const contract = new Contract(contractId);
  return new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: STELLAR_NETWORK.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(timeoutSeconds)
    .build();
}

function decodeNative(value: xdr.ScVal): unknown {
  try {
    return scValToNative(value);
  } catch (error) {
    throw toOnChainError(error, { method: 'decode' });
  }
}

async function readContractValue(
  contractId: string,
  method: string,
  args: xdr.ScVal[] = [],
): Promise<unknown> {
  const server = getRpcServer();
  const account = await getReadOnlySourceAccount(server);
  const transaction = await buildInvocationTransaction(server, account, contractId, method, args);
  let simulation: rpc.Api.SimulateTransactionResponse;
  try {
    simulation = await server.simulateTransaction(transaction);
  } catch (error) {
    throw toOnChainError(error, { contractId, method });
  }
  if (rpc.Api.isSimulationError(simulation)) {
    throw toOnChainError(simulation.error, { contractId, method });
  }
  if (!rpc.Api.isSimulationSuccess(simulation) || !simulation.result) {
    throw new OnChainError('The contract simulation returned no result.', {
      contractId,
      method,
    });
  }
  return decodeNative(simulation.result.retval);
}

async function readOptional(
  contractId: string | null,
  method: string,
  args: xdr.ScVal[] = [],
): Promise<unknown | null> {
  if (!contractId) {
    return null;
  }
  try {
    return await readContractValue(contractId, method, args);
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') {
    return value;
  }
  if (value === null || value === undefined) {
    return fallback;
  }
  return String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'bigint') {
    return Number(value);
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

function asBigInt(value: unknown, fallback = 0n): bigint {
  if (typeof value === 'bigint') {
    return value;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return BigInt(Math.trunc(value));
  }
  if (typeof value === 'string' && value.trim() !== '') {
    try {
      return BigInt(value.trim());
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function normalizeAssetInfo(value: unknown): OnChainAssetInfo | null {
  if (value === null || value === undefined) {
    return null;
  }
  const record = asRecord(value);
  if (!record.asset && !record.symbol) {
    return null;
  }
  return {
    asset: asString(record.asset),
    symbol: asString(record.symbol),
    decimals: asNumber(record.decimals),
    enabled: asBoolean(record.enabled),
  };
}

function normalizeFeeConfig(value: unknown): OnChainFeeConfig | null {
  if (value === null || value === undefined) {
    return null;
  }
  const record = asRecord(value);
  return {
    managementFeeBps: asNumber(record.management_fee_bps),
    performanceFeeBps: asNumber(record.performance_fee_bps),
    feeRecipient: asString(record.fee_recipient),
  };
}

function normalizeRiskLimits(value: unknown): OnChainRiskLimits | null {
  if (value === null || value === undefined) {
    return null;
  }
  const record = asRecord(value);
  return {
    maxSingleDeposit: asBigInt(record.max_single_deposit),
    maxUserDeposit: asBigInt(record.max_user_deposit),
    maxVaultTotalAssets: asBigInt(record.max_vault_total_assets),
    maxSingleWithdrawal: asBigInt(record.max_single_withdrawal),
    maxSingleAllocation: asBigInt(record.max_single_allocation),
    maxStrategyExposureBps: asNumber(record.max_strategy_exposure_bps),
    maxTotalExposureBps: asNumber(record.max_total_exposure_bps),
    maxSlippageBps: asNumber(record.max_slippage_bps),
  };
}

function normalizeStrategyInfo(value: unknown): OnChainStrategyInfo | null {
  if (value === null || value === undefined) {
    return null;
  }
  const record = asRecord(value);
  if (record.id === undefined) {
    return null;
  }
  return {
    id: asNumber(record.id),
    name: asString(record.name),
    adapter: asString(record.adapter),
    asset: asString(record.asset),
    maxAllocationBps: asNumber(record.max_allocation_bps),
    active: asBoolean(record.active),
    createdAt: asNumber(record.created_at),
  };
}

function normalizeVaultRecord(value: unknown): OnChainVaultRecord | null {
  if (value === null || value === undefined) {
    return null;
  }
  const record = asRecord(value);
  if (!record.vault) {
    return null;
  }
  return {
    vault: asString(record.vault),
    shareToken: asString(record.share_token),
    asset: asString(record.asset),
    name: asString(record.name),
    symbol: asString(record.symbol),
    active: asBoolean(record.active),
    createdAt: asNumber(record.created_at),
  };
}

function normalizeVaultInfo(value: unknown): OnChainVaultInfo {
  const record = asRecord(value);
  return {
    vault: asString(record.vault),
    factory: asString(record.factory),
    asset: asString(record.asset),
    shareToken: asString(record.share_token),
    totalAssets: asBigInt(record.total_assets),
    idleAssets: asBigInt(record.idle_assets),
    totalDeployed: asBigInt(record.total_deployed),
    totalShares: asBigInt(record.total_shares),
    sharePrice: asBigInt(record.share_price),
    highWaterMark: asBigInt(record.high_water_mark),
    lastFeeAccrual: asNumber(record.last_fee_accrual),
    active: asBoolean(record.active),
    strategyCount: asNumber(record.strategy_count),
  };
}

function normalizeRewardPool(value: unknown): OnChainRewardPool | null {
  if (value === null || value === undefined) {
    return null;
  }
  const record = asRecord(value);
  if (!record.vault) {
    return null;
  }
  return {
    vault: asString(record.vault),
    shareToken: asString(record.share_token),
    rewardAsset: asString(record.reward_asset),
    rewardRate: asBigInt(record.reward_rate),
    rewardPerShare: asBigInt(record.reward_per_share),
    totalShares: asBigInt(record.total_shares),
    lastUpdate: asNumber(record.last_update),
    periodEnd: asNumber(record.period_end),
    totalFunded: asBigInt(record.total_funded),
    totalAccrued: asBigInt(record.total_accrued),
    totalDistributed: asBigInt(record.total_distributed),
  };
}

function rawAssetSymbolFallback(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

export function normalizeWithdrawalResult(value: unknown): OnChainWithdrawalResult {
  const record = asRecord(value);
  return {
    sharesBurned: asBigInt(record.shares_burned),
    assetsOut: asBigInt(record.assets_out),
  };
}

// ScVal builders
function addressVal(address: string): xdr.ScVal {
  return new Address(address).toScVal();
}

function i128Val(value: bigint): xdr.ScVal {
  return nativeToScVal(value, { type: 'i128' });
}

function u32Val(value: number): xdr.ScVal {
  return nativeToScVal(value, { type: 'u32' });
}

export function normalizeStellarAmount(value: bigint): bigint {
  return value < 0n ? 0n : value;
}

export function computeMinAmount(expected: bigint, slippageBps: number): bigint {
  if (expected <= 0n) {
    return 0n;
  }
  const clamped = BigInt(Math.max(0, Math.min(BPS_DENOMINATOR, Math.trunc(slippageBps))));
  return (expected * (BigInt(BPS_DENOMINATOR) - clamped)) / BigInt(BPS_DENOMINATOR);
}

export function estimateDepositShares(
  amount: bigint,
  totalAssets: bigint,
  totalShares: bigint,
): bigint {
  if (amount <= 0n) {
    return 0n;
  }
  if (totalShares === 0n) {
    return amount;
  }
  if (totalAssets <= 0n) {
    return 0n;
  }
  return (amount * totalShares) / totalAssets;
}

export function estimateWithdrawAssets(
  shares: bigint,
  totalAssets: bigint,
  totalShares: bigint,
): bigint {
  if (shares <= 0n || totalAssets <= 0n || totalShares <= 0n) {
    return 0n;
  }
  return (shares * totalAssets) / totalShares;
}

export function computeSharePrice(totalAssets: bigint, totalShares: bigint): bigint {
  if (totalShares <= 0n) {
    return 0n;
  }
  return (totalAssets * SHARE_PRICE_SCALE) / totalShares;
}

async function simulatePreparedInvocation(
  contractId: string,
  method: string,
  args: xdr.ScVal[],
  sourceAddress: string,
): Promise<PreparedOnChainAction> {
  const server = getRpcServer();
  let account: Account;
  try {
    account = await server.getAccount(sourceAddress);
  } catch (error) {
    const wrapped = toOnChainError(error, { contractId, method });
    if (/not found|account not found/i.test(wrapped.message)) {
      throw new OnChainError(
        'This Stellar account is not funded on the active network, so it cannot submit transactions yet.',
        { contractId, method, cause: error },
      );
    }
    throw wrapped;
  }
  const transaction = await buildInvocationTransaction(
    server,
    account,
    contractId,
    method,
    args,
    60,
  );
  let simulation: rpc.Api.SimulateTransactionResponse;
  try {
    simulation = await server.simulateTransaction(transaction);
  } catch (error) {
    throw toOnChainError(error, { contractId, method });
  }
  if (rpc.Api.isSimulationError(simulation)) {
    throw toOnChainError(simulation.error, { contractId, method });
  }
  if (!rpc.Api.isSimulationSuccess(simulation)) {
    throw new OnChainError(
      'The transaction simulation requested ledger entry restoration and cannot be prepared automatically.',
      { contractId, method },
    );
  }
  let prepared;
  try {
    prepared = rpc.assembleTransaction(transaction, simulation).build();
  } catch (error) {
    throw toOnChainError(error, { contractId, method });
  }
  return {
    preparedXdr: prepared.toXDR(),
    estimatedFeeStroops: prepared.fee,
    returnValue: simulation.result ? decodeNative(simulation.result.retval) : null,
  };
}

export async function prepareDepositAction(input: {
  vaultId: string;
  userAddress: string;
  amount: bigint;
  minShares: bigint;
}): Promise<PreparedOnChainAction & { expectedShares: bigint }> {
  const prepared = await simulatePreparedInvocation(
    input.vaultId,
    'deposit',
    [addressVal(input.userAddress), i128Val(input.amount), i128Val(input.minShares)],
    input.userAddress,
  );
  return { ...prepared, expectedShares: asBigInt(prepared.returnValue) };
}

export async function prepareWithdrawAction(input: {
  vaultId: string;
  userAddress: string;
  shares: bigint;
  minAssetsOut: bigint;
}): Promise<PreparedOnChainAction & { expectedAssetsOut: bigint; sharesBurned: bigint }> {
  const prepared = await simulatePreparedInvocation(
    input.vaultId,
    'withdraw',
    [addressVal(input.userAddress), i128Val(input.shares), i128Val(input.minAssetsOut)],
    input.userAddress,
  );
  const result = normalizeWithdrawalResult(prepared.returnValue);
  return {
    ...prepared,
    sharesBurned: result.sharesBurned,
    expectedAssetsOut: result.assetsOut,
  };
}

export async function prepareClaimAction(input: {
  userAddress: string;
  vaultId: string;
}): Promise<PreparedOnChainAction & { expectedClaim: bigint }> {
  const distributor = getContractId('yieldDistributor');
  const prepared = await simulatePreparedInvocation(
    distributor,
    'claim',
    [addressVal(input.userAddress), addressVal(input.vaultId)],
    input.userAddress,
  );
  return { ...prepared, expectedClaim: asBigInt(prepared.returnValue) };
}

function getHorizonLikePollDelay(attempt: number): number {
  return attempt < 3 ? 1000 : 2000;
}

export async function submitSignedOnChainTransaction(
  signedXdr: string,
): Promise<{ hash: string; ledger: number }> {
  const server = getRpcServer();
  let transaction;
  try {
    transaction = TransactionBuilder.fromXDR(signedXdr, STELLAR_NETWORK.networkPassphrase);
  } catch (error) {
    throw toOnChainError(error, { method: 'fromXDR' });
  }
  let sendResult: rpc.Api.SendTransactionResponse;
  try {
    sendResult = await server.sendTransaction(transaction);
  } catch (error) {
    throw toOnChainError(error, { method: 'sendTransaction' });
  }
  if (sendResult.status === 'ERROR') {
    throw new OnChainError(
      'The network rejected the signed transaction before inclusion. No funds were moved.',
      { method: 'sendTransaction' },
    );
  }
  const hash = sendResult.hash;
  for (let attempt = 0; attempt < 25; attempt += 1) {
    try {
      const status = await server.getTransaction(hash);
      if (status.status === rpc.Api.GetTransactionStatus.SUCCESS) {
        return { hash, ledger: status.ledger };
      }
      if (status.status === rpc.Api.GetTransactionStatus.FAILED) {
        throw new OnChainError(
          'The transaction was included in a ledger but failed on-chain. No state change was applied.',
          { method: 'getTransaction' },
        );
      }
    } catch (error) {
      if (error instanceof OnChainError) {
        throw error;
      }
      const wrapped = toOnChainError(error, { method: 'getTransaction' });
      if (attempt >= 24) {
        throw wrapped;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, getHorizonLikePollDelay(attempt)));
  }
  throw new OnChainError(
    `Transaction ${hash.slice(0, 10)}… was submitted but confirmation was not observed yet. Check the explorer before retrying.`,
    { method: 'getTransaction' },
  );
}

export function vaultFactoryAvailable(): boolean {
  return Boolean(CONTRACTS_CONFIGURED && STELLAR_NETWORK.contracts.vaultFactory);
}

export async function fetchVaultRecord(vaultId: string): Promise<OnChainVaultRecord | null> {
  const factory = getContractId('vaultFactory');
  const raw = await readContractValue(factory, 'get_vault_record', [addressVal(vaultId)]);
  return normalizeVaultRecord(raw);
}

export async function fetchVaultCount(): Promise<number> {
  const factory = getContractId('vaultFactory');
  const raw = await readContractValue(factory, 'get_vault_count');
  return asNumber(raw);
}

export async function fetchVaultAddresses(offset: number, limit: number): Promise<string[]> {
  const factory = getContractId('vaultFactory');
  const raw = await readContractValue(factory, 'get_vaults', [u32Val(offset), u32Val(limit)]);
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((value): value is string => typeof value === 'string');
}

export async function fetchVaultInfo(vaultId: string): Promise<OnChainVaultInfo> {
  const raw = await readContractValue(vaultId, 'get_vault_info');
  return normalizeVaultInfo(raw);
}

export async function fetchOnChainVaultRecord(vaultId: string): Promise<OnChainVaultRecord | null> {
  return fetchVaultRecord(vaultId);
}

export async function fetchOnChainVaultRecordList(): Promise<OnChainVaultRecord[]> {
  const count = await fetchVaultCount();
  if (count <= 0) {
    return [];
  }
  const addresses: string[] = [];
  const pageSize = 50;
  for (let offset = 0; offset < count && offset < 500; offset += pageSize) {
    const page = await fetchVaultAddresses(offset, pageSize);
    addresses.push(...page);
    if (page.length < pageSize) {
      break;
    }
  }
  const records = await Promise.all(
    addresses.map(async (address) => {
      try {
        return await fetchVaultRecord(address);
      } catch {
        return null;
      }
    }),
  );
  return records.filter((record): record is OnChainVaultRecord => record !== null);
}

export async function fetchVaultSummaries(): Promise<OnChainVaultSummary[]> {
  const records = await fetchOnChainVaultRecordList();
  if (records.length === 0) {
    return [];
  }
  const registry = STELLAR_NETWORK.contracts.assetRegistry;
  const emergency = STELLAR_NETWORK.contracts.emergencyManager;
  return Promise.all(
    records.map(async (record) => {
      const [infoResult, depositPausedRaw, vaultPausedRaw] = await Promise.all([
        fetchVaultInfo(record.vault)
          .then((info) => ({ info, error: null as string | null }))
          .catch((error: unknown) => ({
            info: null,
            error: error instanceof Error ? error.message : 'Could not read vault state.',
          })),
        readOptional(emergency, 'is_deposit_paused', [addressVal(record.vault)]),
        readOptional(emergency, 'is_vault_paused', [addressVal(record.vault)]),
      ]);
      const assetSource = infoResult.info?.asset ?? record.asset;
      const assetInfo = normalizeAssetInfo(
        await readOptional(registry, 'get_asset', [addressVal(assetSource)]),
      );
      return {
        record,
        info: infoResult.info,
        assetInfo,
        depositPaused: typeof depositPausedRaw === 'boolean' ? depositPausedRaw : null,
        vaultPaused: typeof vaultPausedRaw === 'boolean' ? vaultPausedRaw : null,
        infoError: infoResult.error,
      };
    }),
  );
}

export async function fetchVaultDetails(
  vaultId: string,
  userAddress: string | null,
): Promise<OnChainVaultDetails> {
  if (!isConfiguredContractId(vaultId)) {
    throw new OnChainError('That is not a valid Stellar contract ID.');
  }
  const record = await fetchVaultRecord(vaultId);
  if (!record) {
    throw new OnChainError('This vault is not registered in the VaultFactory.', { code: 17 });
  }
  const info = await fetchVaultInfo(vaultId);

  const registry = STELLAR_NETWORK.contracts.assetRegistry;
  const emergency = STELLAR_NETWORK.contracts.emergencyManager;
  const feeManager = STELLAR_NETWORK.contracts.feeManager;
  const riskManager = STELLAR_NETWORK.contracts.riskManager;
  const yieldDistributor = STELLAR_NETWORK.contracts.yieldDistributor;
  const strategyRegistry = STELLAR_NETWORK.contracts.strategyRegistry;
  const validatedUser = userAddress && /^G[A-Z2-7]{55}$/.test(userAddress) ? userAddress : null;

  const [
    assetInfoRaw,
    shareSymbolRaw,
    shareDecimalsRaw,
    assetTokenSymbolRaw,
    assetTokenDecimalsRaw,
    depositPausedRaw,
    vaultPausedRaw,
    feeConfigRaw,
    riskLimitsRaw,
    poolRaw,
    userSharesRaw,
    userPositionRaw,
    assetBalanceRaw,
    claimableRaw,
    strategyIdsRaw,
  ] = await Promise.all([
    readOptional(registry, 'get_asset', [addressVal(info.asset)]),
    readOptional(info.shareToken, 'symbol'),
    readOptional(info.shareToken, 'decimals'),
    readOptional(info.asset, 'symbol'),
    readOptional(info.asset, 'decimals'),
    readOptional(emergency, 'is_deposit_paused', [addressVal(vaultId)]),
    readOptional(emergency, 'is_vault_paused', [addressVal(vaultId)]),
    readOptional(feeManager, 'get_fee_config'),
    readOptional(riskManager, 'get_effective_limits'),
    readOptional(yieldDistributor, 'get_pool', [addressVal(vaultId)]),
    validatedUser
      ? readOptional(vaultId, 'get_user_shares', [addressVal(validatedUser)])
      : Promise.resolve(null),
    validatedUser
      ? readOptional(vaultId, 'get_user_position', [addressVal(validatedUser)])
      : Promise.resolve(null),
    validatedUser
      ? readOptional(info.asset, 'balance', [addressVal(validatedUser)])
      : Promise.resolve(null),
    validatedUser
      ? readOptional(yieldDistributor, 'get_claimable', [
          addressVal(vaultId),
          addressVal(validatedUser),
        ])
      : Promise.resolve(null),
    readOptional(vaultId, 'get_strategy_ids'),
  ]);

  const assetInfo = normalizeAssetInfo(assetInfoRaw);
  const assetDecimalsFromRegistry = assetInfo?.decimals;
  const assetTokenDecimals =
    typeof assetTokenDecimalsRaw === 'number' ? assetTokenDecimalsRaw : null;
  const assetDecimals = assetDecimalsFromRegistry ?? assetTokenDecimals ?? 7;
  const shareDecimalsRawValue = typeof shareDecimalsRaw === 'number' ? shareDecimalsRaw : null;
  const shareDecimals = shareDecimalsRawValue ?? assetDecimals;

  const strategyIds = Array.isArray(strategyIdsRaw)
    ? strategyIdsRaw.map((value) => asNumber(value, -1)).filter((value) => value >= 0)
    : [];

  const strategies = await Promise.all(
    strategyIds.map(async (strategyId) => {
      const [positionRaw, infoRaw] = await Promise.all([
        readOptional(vaultId, 'get_strategy_position', [u32Val(strategyId)]),
        readOptional(strategyRegistry, 'get_strategy', [u32Val(strategyId)]),
      ]);
      return {
        strategyId,
        position: asBigInt(positionRaw),
        info: normalizeStrategyInfo(infoRaw),
      } satisfies OnChainVaultStrategyPosition;
    }),
  );

  const rewardPool = normalizeRewardPool(poolRaw);
  let rewardAssetSymbol: string | null = null;
  let rewardAssetDecimals = assetDecimals;
  if (rewardPool) {
    if (rewardPool.rewardAsset === info.asset) {
      rewardAssetSymbol = assetInfo?.symbol ?? rawAssetSymbolFallback(assetTokenSymbolRaw);
      rewardAssetDecimals = assetDecimals;
    } else {
      const [rewardSymbolRaw, rewardDecimalsRaw] = await Promise.all([
        readOptional(rewardPool.rewardAsset, 'symbol'),
        readOptional(rewardPool.rewardAsset, 'decimals'),
      ]);
      rewardAssetSymbol = typeof rewardSymbolRaw === 'string' ? rewardSymbolRaw : null;
      rewardAssetDecimals = typeof rewardDecimalsRaw === 'number' ? rewardDecimalsRaw : 7;
    }
  }

  return {
    record,
    info,
    assetInfo,
    assetDecimals,
    rawAssetSymbol: assetInfo?.symbol ?? rawAssetSymbolFallback(assetTokenSymbolRaw),
    shareSymbol: typeof shareSymbolRaw === 'string' ? shareSymbolRaw : null,
    shareDecimals,
    depositPaused: depositPausedRaw === true,
    vaultPaused: vaultPausedRaw === true,
    feeConfig: normalizeFeeConfig(feeConfigRaw),
    riskLimits: normalizeRiskLimits(riskLimitsRaw),
    rewardPool,
    rewardAssetSymbol,
    rewardAssetDecimals,
    claimable: asBigInt(claimableRaw),
    userShares: userSharesRaw === null ? null : asBigInt(userSharesRaw),
    userPosition: userPositionRaw === null ? null : asBigInt(userPositionRaw),
    assetBalance: assetBalanceRaw === null ? null : asBigInt(assetBalanceRaw),
    strategies,
  };
}

export async function fetchVaultStrategyInfo(
  strategyId: number,
): Promise<OnChainStrategyInfo | null> {
  const registry = STELLAR_NETWORK.contracts.strategyRegistry;
  if (!registry) {
    return null;
  }
  const raw = await readOptional(registry, 'get_strategy', [u32Val(strategyId)]);
  return normalizeStrategyInfo(raw);
}

export async function fetchStrategyCount(): Promise<number | null> {
  const registry = STELLAR_NETWORK.contracts.strategyRegistry;
  if (!registry) {
    return null;
  }
  const raw = await readOptional(registry, 'get_strategy_count');
  return raw === null ? null : asNumber(raw);
}

export async function fetchStrategyListOnChain(): Promise<OnChainStrategyInfo[]> {
  const count = await fetchStrategyCount();
  if (!count || count <= 0) {
    return [];
  }
  const ids = Array.from({ length: Math.min(count, 100) }, (_, index) => index + 1);
  const entries = await Promise.all(ids.map((id) => fetchVaultStrategyInfo(id)));
  return entries.filter((entry): entry is OnChainStrategyInfo => entry !== null);
}

export interface OnChainUserVaultPosition {
  record: OnChainVaultRecord;
  shares: bigint;
  position: bigint;
  assetDecimals: number;
  shareDecimals: number;
  assetSymbol: string | null;
}

export async function fetchOnChainUserPositions(
  userAddress: string,
): Promise<OnChainUserVaultPosition[]> {
  if (!/^G[A-Z2-7]{55}$/.test(userAddress)) {
    return [];
  }
  const records = await fetchOnChainVaultRecordList();
  if (records.length === 0) {
    return [];
  }
  const registry = STELLAR_NETWORK.contracts.assetRegistry;
  return Promise.all(
    records.map(async (record) => {
      const [sharesRaw, positionRaw, assetInfoRaw, shareDecimalsRaw, assetTokenDecimalsRaw] =
        await Promise.all([
          readOptional(record.vault, 'get_user_shares', [addressVal(userAddress)]),
          readOptional(record.vault, 'get_user_position', [addressVal(userAddress)]),
          readOptional(registry, 'get_asset', [addressVal(record.asset)]),
          readOptional(record.shareToken, 'decimals'),
          readOptional(record.asset, 'decimals'),
        ]);
      const assetInfo = normalizeAssetInfo(assetInfoRaw);
      const assetDecimals =
        assetInfo?.decimals ??
        (typeof assetTokenDecimalsRaw === 'number' ? assetTokenDecimalsRaw : 7);
      const shareDecimals = typeof shareDecimalsRaw === 'number' ? shareDecimalsRaw : assetDecimals;
      return {
        record,
        shares: asBigInt(sharesRaw),
        position: asBigInt(positionRaw),
        assetDecimals,
        shareDecimals,
        assetSymbol: assetInfo?.symbol ?? null,
      } satisfies OnChainUserVaultPosition;
    }),
  );
}

export async function fetchOnChainAssetInfo(
  assetAddress: string,
): Promise<OnChainAssetInfo | null> {
  if (!isConfiguredContractId(assetAddress)) {
    return null;
  }
  const registry = STELLAR_NETWORK.contracts.assetRegistry;
  if (!registry) {
    return null;
  }
  const raw = await readOptional(registry, 'get_asset', [addressVal(assetAddress)]);
  return normalizeAssetInfo(raw);
}
