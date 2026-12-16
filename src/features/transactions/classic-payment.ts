import {
  Asset,
  BASE_FEE,
  Horizon,
  Memo,
  Operation,
  TransactionBuilder,
} from '@stellar/stellar-sdk';
import { STELLAR_NETWORK } from '@/config/stellar';
import { WalletError, signTransactionWithWallet } from '@/features/wallet/freighter';
import { networkLabel } from '@/lib/formatting/labels';
import { STELLAR_ADDRESS_REGEX } from '@/lib/validation/schemas';
import type { Asset as RegistryAsset } from '@/types/api';

export class ClassicPaymentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ClassicPaymentError';
  }
}

export type ClassicPaymentAssetResolution =
  { ok: true; asset: Asset; registryAsset: RegistryAsset } | { ok: false; reason: string };

function normalizeRegistryNetwork(value: string): string | null {
  const lower = value.trim().toLowerCase();
  if (lower === 'public') {
    return 'mainnet';
  }
  if (lower === 'testnet' || lower === 'mainnet' || lower === 'futurenet') {
    return lower;
  }
  return null;
}

export function resolveClassicPaymentAsset(
  assetSymbol: string,
  registryAssets: RegistryAsset[],
): ClassicPaymentAssetResolution {
  const normalized = assetSymbol.trim().toUpperCase();
  const matches = registryAssets.filter((asset) => asset.symbol.toUpperCase() === normalized);
  if (matches.length === 0) {
    return {
      ok: false,
      reason: `No asset in the backend asset registry matches symbol ${assetSymbol}. A classic Stellar payment can only be built for a registry asset.`,
    };
  }
  const active = matches.find((asset) => asset.isActive);
  if (!active) {
    return {
      ok: false,
      reason: `The registry asset ${normalized} is inactive, so a classic Stellar payment cannot be built for it.`,
    };
  }
  const assetNetwork = normalizeRegistryNetwork(active.network);
  if (assetNetwork && assetNetwork !== STELLAR_NETWORK.name) {
    return {
      ok: false,
      reason: `Registry asset ${normalized} is configured for ${networkLabel(active.network)}, but the app is connected to ${STELLAR_NETWORK.label}.`,
    };
  }
  if (active.assetType === 'NATIVE') {
    return { ok: true, asset: Asset.native(), registryAsset: active };
  }
  if (active.issuer && STELLAR_ADDRESS_REGEX.test(active.issuer)) {
    try {
      return {
        ok: true,
        asset: new Asset(active.symbol.toUpperCase(), active.issuer),
        registryAsset: active,
      };
    } catch (error) {
      return {
        ok: false,
        reason:
          error instanceof Error
            ? `The registry asset cannot be represented as a classic Stellar asset: ${error.message}`
            : 'The registry asset cannot be represented as a classic Stellar asset.',
      };
    }
  }
  return {
    ok: false,
    reason: active.contractAddress
      ? `${normalized} is a Soroban contract token without a classic Stellar issuer. Classic Stellar payments cannot transfer it; use the contract or vault flow instead.`
      : `${normalized} has no Stellar issuer recorded in the asset registry, so a classic Stellar payment cannot be built for it.`,
  };
}

export function estimateClassicPaymentFeeStroops(): string {
  return BASE_FEE;
}

function extractHorizonFailure(error: unknown): string {
  const candidate = error as {
    response?: {
      data?: {
        title?: string;
        detail?: string;
        extras?: {
          result_codes?: { transaction?: string; operations?: string[] };
        };
      };
    };
  };
  const data = candidate?.response?.data;
  if (!data) {
    return `Could not reach Stellar Horizon (${STELLAR_NETWORK.horizonUrl}). The transaction was not submitted.`;
  }
  const codeMessages: Record<string, string> = {
    op_underfunded:
      'The source account does not have enough balance of this asset, or the destination lacks the required trustline.',
    op_no_destination: 'The destination account does not exist on the Stellar network.',
    op_no_trust: 'The destination account has no trustline for this asset.',
    op_no_issuer: 'The asset issuer account does not exist on this network.',
    op_src_no_trust: 'The source account has no trustline for this asset.',
    op_not_authorized: 'The asset issuer has not authorized the source account to hold this asset.',
    op_line_full: 'The destination trustline cannot accept more of this asset.',
    tx_bad_auth: 'The transaction was not signed by the required source account.',
    tx_insufficient_balance:
      'The source account does not have enough XLM to cover the fee and minimum reserve.',
    tx_too_late: 'The transaction expired before it was submitted. Try again.',
    tx_bad_seq: 'The source account sequence number changed before submission. Try again.',
  };
  const parts: string[] = [];
  const txCode = data.extras?.result_codes?.transaction;
  if (txCode) {
    parts.push(codeMessages[txCode] ?? `Horizon transaction code: ${txCode}.`);
  }
  const opCodes = data.extras?.result_codes?.operations ?? [];
  for (const code of opCodes) {
    if (code && code !== 'op_success') {
      parts.push(codeMessages[code] ?? `Horizon operation code: ${code}.`);
    }
  }
  if (parts.length === 0) {
    parts.push(data.detail || data.title || 'Stellar Horizon rejected the transaction.');
  }
  return parts.join(' ');
}

export interface ClassicPaymentRequest {
  sourceAddress: string;
  destination: string;
  amount: string;
  asset: Asset;
  memo?: string;
}

export interface ClassicPaymentReceipt {
  hash: string;
  ledger: number | null;
  feeStroops: string;
}

export async function sendClassicPayment(
  request: ClassicPaymentRequest,
): Promise<ClassicPaymentReceipt> {
  const memo = request.memo?.trim() ?? '';
  if (new TextEncoder().encode(memo).length > 28) {
    throw new ClassicPaymentError(
      'Stellar text memos can be at most 28 bytes. Edit or remove the memo before building the payment.',
    );
  }
  const server = new Horizon.Server(STELLAR_NETWORK.horizonUrl);
  let account;
  try {
    account = await server.loadAccount(request.sourceAddress);
  } catch (error) {
    throw new ClassicPaymentError(
      error instanceof Error && 'response' in error
        ? `Could not load source account ${request.sourceAddress} from Stellar Horizon. The account may not be funded on ${STELLAR_NETWORK.label}.`
        : `Could not reach Stellar Horizon (${STELLAR_NETWORK.horizonUrl}) to load the source account.`,
    );
  }

  let transaction;
  try {
    const builder = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: STELLAR_NETWORK.networkPassphrase,
    })
      .addOperation(
        Operation.payment({
          destination: request.destination,
          asset: request.asset,
          amount: request.amount,
        }),
      )
      .setTimeout(180);
    if (memo) {
      builder.addMemo(Memo.text(memo));
    }
    transaction = builder.build();
  } catch (error) {
    throw new ClassicPaymentError(
      error instanceof Error
        ? `Could not build the Stellar payment: ${error.message}`
        : 'Could not build the Stellar payment transaction.',
    );
  }

  const signedXdr = await signTransactionWithWallet(transaction.toXDR(), request.sourceAddress);
  let signedTransaction;
  try {
    signedTransaction = TransactionBuilder.fromXDR(signedXdr, STELLAR_NETWORK.networkPassphrase);
  } catch {
    throw new ClassicPaymentError(
      'The signed transaction returned by Freighter could not be decoded for this network.',
    );
  }

  let result;
  try {
    result = await server.submitTransaction(signedTransaction);
  } catch (error) {
    throw new ClassicPaymentError(extractHorizonFailure(error));
  }

  return {
    hash: result.hash,
    ledger: typeof result.ledger === 'number' ? result.ledger : null,
    feeStroops: String(transaction.fee),
  };
}

export function classicPaymentErrorMessage(error: unknown): string {
  if (error instanceof ClassicPaymentError || error instanceof WalletError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'The classic Stellar payment could not be completed.';
}
