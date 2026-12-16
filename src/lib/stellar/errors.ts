export class OnChainError extends Error {
  readonly code: number | null;
  readonly contractId: string | null;
  readonly method: string | null;

  constructor(
    message: string,
    options: {
      code?: number | null;
      contractId?: string | null;
      method?: string | null;
      cause?: unknown;
    } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'OnChainError';
    this.code = options.code ?? null;
    this.contractId = options.contractId ?? null;
    this.method = options.method ?? null;
  }
}

const CONTRACT_ERROR_MESSAGES: Record<number, string> = {
  1: 'The contract rejected this request because the account is not authorized.',
  2: 'The contract rejected an invalid argument.',
  3: 'Amount must be greater than zero.',
  4: 'The contract calculation overflowed.',
  5: 'The contract is not initialized yet.',
  6: 'The contract is already initialized.',
  7: 'The connected wallet does not hold the required role for this action.',
  8: 'There is no pending admin transfer.',
  9: 'The connected wallet is not the pending admin.',
  10: 'The proposed admin is already the current admin.',
  11: 'That role cannot be granted or renounced.',
  12: 'This asset is already registered.',
  13: 'This asset is not registered in the on-chain asset registry.',
  14: 'This asset is disabled in the on-chain asset registry.',
  15: 'The asset does not match the vault or strategy configuration.',
  16: 'A vault already exists for this asset.',
  17: 'This vault was not found in the VaultFactory registry.',
  18: 'This vault is deactivated. Withdrawals may still be available.',
  19: 'Deposits are paused for this vault by the emergency or pause controls.',
  20: 'The deposit exceeds a single-deposit or vault total limit.',
  21: 'The withdrawal exceeds a configured limit.',
  22: 'The deposit exceeds the per-user deposit limit.',
  23: 'The allocation exceeds a strategy or total exposure limit.',
  24: 'The allocation exceeds a single or strategy cap.',
  25: 'The slippage tolerance was exceeded. Refresh the quote and try again.',
  26: 'This strategy adapter and asset pair is already registered.',
  27: 'Strategy not found, or it has not been recorded for this vault.',
  28: 'This strategy is inactive.',
  29: 'This strategy or vault is paused or blocked by the emergency manager.',
  30: 'A risk limit or strategy allocation cap is invalid.',
  31: 'The fee is above the hard cap.',
  32: 'The fee configuration is invalid.',
  33: 'A global emergency is already active.',
  34: 'There is no active emergency or override to clear.',
  35: 'This vault is not paused.',
  36: 'You do not have enough vault shares for this withdrawal.',
  37: 'The vault does not have enough idle liquidity to complete this withdrawal right now.',
  38: 'The token account balance is too low to complete this transaction.',
  39: 'Share transfers and approvals are disabled. Vault shares are non-transferable.',
  40: 'This operation is not supported.',
  41: 'There are no rewards available to claim.',
  42: 'A reward pool is already configured for this vault.',
  43: 'No reward pool is configured for this vault.',
  44: 'The reward period end must be in the future.',
  45: 'The vault detected a reentrant call and rejected the transaction.',
  46: 'The calling vault is not registered in the VaultFactory.',
  47: 'The Wasm hash is invalid.',
  48: 'The share price calculation is invalid (for example, a zero amount of shares would be issued).',
  49: 'The recipient address is invalid.',
  50: 'Treasury authorization failed.',
  51: 'The strategy executor vault factory is not configured.',
  52: 'The emergency override attempts to loosen limits.',
  53: 'The vault reached the maximum of 16 strategy positions.',
  54: 'The token decimals are invalid or do not match the token contract.',
  55: 'The token symbol is invalid or its length is out of range.',
  56: 'The vault pause flag is already set.',
  57: 'The strategy block flag is already set.',
  58: 'The contract state does not allow this operation.',
  59: 'There are no accrued fees to collect or process.',
  60: 'Duplicate registration or role grant.',
};

export function contractErrorMessage(code: number | null): string {
  if (code === null) {
    return 'The on-chain contract rejected this request.';
  }
  return (
    CONTRACT_ERROR_MESSAGES[code] ??
    `The on-chain contract rejected this request (error code ${code}).`
  );
}

export function extractContractErrorCode(message: string): number | null {
  const patterns = [
    /Error\(Contract,\s*#(\d+)\)/i,
    /Contract,\s*#(\d+)/i,
    /contract error[:#\s]*(\d+)/i,
    /Error::(\d+)/,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(message);
    if (match?.[1]) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return null;
}

export function toOnChainError(
  error: unknown,
  context: { contractId?: string | null; method?: string | null } = {},
): OnChainError {
  if (error instanceof OnChainError) {
    return error;
  }
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'The on-chain request failed.';
  const code = extractContractErrorCode(rawMessage);
  if (code !== null) {
    return new OnChainError(contractErrorMessage(code), {
      code,
      contractId: context.contractId ?? null,
      method: context.method ?? null,
      cause: error,
    });
  }
  if (/failed to fetch|networkerror|fetch failed|load failed/i.test(rawMessage)) {
    return new OnChainError(
      'Could not reach the Soroban RPC endpoint. Check your connection and try again.',
      { contractId: context.contractId ?? null, method: context.method ?? null, cause: error },
    );
  }
  return new OnChainError(rawMessage, {
    code: null,
    contractId: context.contractId ?? null,
    method: context.method ?? null,
    cause: error,
  });
}
