'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Coins,
  Download,
  ExternalLink,
  Gift,
  Info,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Field } from '@/components/shared/field';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { explorerTxUrl } from '@/config/stellar';
import { WalletError, signTransactionWithWallet } from '@/features/wallet/freighter';
import { useWalletConnection } from '@/features/wallet/use-wallet-connection';
import {
  computeMinAmount,
  estimateDepositShares,
  estimateWithdrawAssets,
  prepareClaimAction,
  prepareDepositAction,
  prepareWithdrawAction,
  submitSignedOnChainTransaction,
  type OnChainVaultDetails,
} from '@/lib/stellar/onchain';
import { toOnChainError } from '@/lib/stellar/errors';
import { formatTokenUnits } from '@/lib/stellar/format';
import {
  baseUnitsToDecimalString,
  decimalToBaseUnits,
  formatAmount,
} from '@/lib/formatting/amount';
import { formatDateTime } from '@/lib/formatting/date';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage, shortenAddress } from '@/lib/utilities/utils';
import { amountSchemaForDecimals } from '@/lib/validation/schemas';

const SLIPPAGE_OPTIONS = [
  { value: '10', label: '0.1%' },
  { value: '50', label: '0.5%' },
  { value: '100', label: '1.0%' },
  { value: '200', label: '2.0%' },
];

type ActionPhase = 'idle' | 'signing' | 'submitting' | 'success' | 'error';

type WalletConnection = ReturnType<typeof useWalletConnection>;

function actionErrorMessage(error: unknown): string {
  if (error instanceof WalletError) {
    return error.message;
  }
  if (error instanceof Error && error.name === 'OnChainError') {
    return error.message;
  }
  return toOnChainError(error).message;
}

function useOnChainAction() {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<ActionPhase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [successHash, setSuccessHash] = useState<string | null>(null);

  const busy = phase === 'signing' || phase === 'submitting';

  function reset() {
    setPhase('idle');
    setError(null);
    setSuccessHash(null);
  }

  async function signAndSubmit(
    preparedXdr: string,
    signerAddress: string,
    onConfirmed?: (hash: string) => void,
  ) {
    setError(null);
    setSuccessHash(null);
    setPhase('signing');
    try {
      const signedXdr = await signTransactionWithWallet(preparedXdr, signerAddress);
      setPhase('submitting');
      const result = await submitSignedOnChainTransaction(signedXdr);
      setSuccessHash(result.hash);
      setPhase('success');
      toast.success('Transaction confirmed on-chain.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.onChain });
      onConfirmed?.(result.hash);
    } catch (caught) {
      setError(actionErrorMessage(caught));
      setPhase('error');
    }
  }

  return { phase, busy, error, successHash, reset, signAndSubmit };
}

function TransactionOutcome({
  phase,
  error,
  successHash,
  successMessage,
}: {
  phase: ActionPhase;
  error: string | null;
  successHash: string | null;
  successMessage: string;
}) {
  if (phase === 'error' && error) {
    return (
      <Alert variant="destructive">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Transaction did not complete</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </div>
      </Alert>
    );
  }
  if (phase === 'success' && successHash) {
    return (
      <Alert variant="success">
        <CheckCircle2 aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>{successMessage}</AlertTitle>
          <AlertDescription>
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs break-all text-foreground">{successHash}</span>
              <a
                href={explorerTxUrl(successHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
              >
                View on explorer
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </span>
          </AlertDescription>
        </div>
      </Alert>
    );
  }
  return null;
}

function SignerGate({
  wallet,
  vaultId,
  children,
}: {
  wallet: WalletConnection;
  vaultId: string;
  children: ReactNode;
}) {
  if (wallet.mismatch) {
    return (
      <Alert variant="destructive">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-2">
          <AlertTitle>Connected wallet does not match your session</AlertTitle>
          <AlertDescription>
            Freighter is connected as{' '}
            <span className="font-mono">{shortenAddress(wallet.connectedAddress ?? '', 6, 4)}</span>
            , but your verified session wallet is{' '}
            <span className="font-mono">
              {shortenAddress(wallet.sessionWallet?.address ?? '', 6, 4)}
            </span>
            . Financial actions are blocked until they match.
          </AlertDescription>
          <Button size="sm" variant="outline" asChild>
            <Link href={`/connect-wallet?next=${encodeURIComponent(`/vaults/${vaultId}`)}`}>
              Reconnect wallet
            </Link>
          </Button>
        </div>
      </Alert>
    );
  }
  if (!wallet.canSign) {
    return (
      <Alert variant="warning">
        <Wallet aria-hidden="true" />
        <div className="space-y-2">
          <AlertTitle>Connect Freighter to simulate, sign, and submit</AlertTitle>
          <AlertDescription>
            Vault actions must be signed by the wallet owner. Read-only vault data remains available
            without Freighter.
          </AlertDescription>
          <Button size="sm" variant="outline" asChild>
            <Link href={`/connect-wallet?next=${encodeURIComponent(`/vaults/${vaultId}`)}`}>
              Connect wallet
            </Link>
          </Button>
        </div>
      </Alert>
    );
  }
  return <>{children}</>;
}

function parseAmountInput(
  raw: string,
  decimals: number,
  label: string,
): { value: bigint | null; error: string | null } {
  const parsed = amountSchemaForDecimals(decimals).safeParse(raw);
  if (!parsed.success) {
    return {
      value: null,
      error: parsed.error.issues[0]?.message ?? `Enter a valid ${label} amount.`,
    };
  }
  try {
    const value = decimalToBaseUnits(raw.trim(), decimals);
    if (value <= 0n) {
      return { value: null, error: `${label} must be greater than zero.` };
    }
    return { value, error: null };
  } catch (error) {
    return { value: null, error: getErrorMessage(error, `Enter a valid ${label} amount.`) };
  }
}

function FeeRow({ stroops }: { stroops: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">Estimated network fee</span>
      <span className="font-numeric font-medium">
        {formatAmount(stroops, { maxFractionDigits: 7 })} XLM
      </span>
    </div>
  );
}

function SlippageField({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Field
      id={id}
      label="Slippage tolerance"
      hint="Sets the minimum shares or assets the contract will accept. A higher tolerance tolerates more movement but accepts a worse result."
    >
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SLIPPAGE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function DepositForm({
  details,
  vaultId,
  wallet,
}: {
  details: OnChainVaultDetails;
  vaultId: string;
  wallet: WalletConnection;
}) {
  const assetSymbol = details.rawAssetSymbol ?? 'asset';
  const shareSymbol = details.shareSymbol ?? 'shares';
  const assetDecimals = details.assetDecimals;
  const action = useOnChainAction();

  const [amount, setAmount] = useState('');
  const [slippage, setSlippage] = useState('50');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [preview, setPreview] = useState<{
    preparedXdr: string;
    estimatedFeeStroops: string;
    simulatedShares: bigint;
    minShares: bigint;
    amountBase: bigint;
  } | null>(null);

  const blocked = !details.info.active
    ? 'This vault is inactive. New deposits are disabled by the contract.'
    : details.depositPaused
      ? 'Deposits are paused for this vault by the emergency manager. Existing shares can still be withdrawn.'
      : null;

  function clearTransient() {
    setPreview(null);
    setFieldError(null);
    setPrepareError(null);
    action.reset();
  }

  async function handlePrepare() {
    if (!wallet.signerAddress || action.busy || preparing || blocked) {
      return;
    }
    const parsed = parseAmountInput(amount, assetDecimals, assetSymbol);
    if (parsed.error || parsed.value === null) {
      setFieldError(parsed.error);
      return;
    }
    if (details.assetBalance !== null && parsed.value > details.assetBalance) {
      setFieldError(
        `Amount exceeds your wallet ${assetSymbol} balance of ${formatTokenUnits(details.assetBalance, assetDecimals, { symbol: assetSymbol })}.`,
      );
      return;
    }
    const estimate = estimateDepositShares(
      parsed.value,
      details.info.totalAssets,
      details.info.totalShares,
    );
    if (estimate <= 0n) {
      setFieldError(
        'At the current share price this amount would mint zero shares. Increase the amount.',
      );
      return;
    }
    const slippageBps = Number.parseInt(slippage, 10);
    const minShares = computeMinAmount(estimate, slippageBps);
    setPreparing(true);
    setPrepareError(null);
    setFieldError(null);
    action.reset();
    try {
      const prepared = await prepareDepositAction({
        vaultId,
        userAddress: wallet.signerAddress,
        amount: parsed.value,
        minShares,
      });
      setPreview({
        preparedXdr: prepared.preparedXdr,
        estimatedFeeStroops: prepared.estimatedFeeStroops,
        simulatedShares: prepared.expectedShares,
        minShares,
        amountBase: parsed.value,
      });
    } catch (caught) {
      setPrepareError(actionErrorMessage(caught));
    } finally {
      setPreparing(false);
    }
  }

  if (blocked) {
    return (
      <Alert variant="warning">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Deposits are unavailable</AlertTitle>
          <AlertDescription>{blocked}</AlertDescription>
        </div>
      </Alert>
    );
  }

  return (
    <SignerGate wallet={wallet} vaultId={vaultId}>
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Deposit {assetSymbol} into the vault and receive non-transferable vault shares. The
          transaction is simulated first; you review the result and sign it in Freighter.
        </p>

        <Field
          id="vault-deposit-amount"
          label={`Amount (${assetSymbol})`}
          required
          error={fieldError ?? undefined}
          hint={
            details.assetBalance !== null
              ? `Wallet balance: ${formatTokenUnits(details.assetBalance, assetDecimals, { symbol: assetSymbol })}`
              : 'Wallet asset balance could not be read from the token contract.'
          }
        >
          <div className="relative">
            <Input
              id="vault-deposit-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);
                clearTransient();
              }}
              disabled={action.busy || preparing}
              className="pr-16"
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={
                fieldError
                  ? 'vault-deposit-amount-error vault-deposit-amount-hint'
                  : 'vault-deposit-amount-hint'
              }
            />
            {details.assetBalance !== null && details.assetBalance > 0n ? (
              <button
                type="button"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded px-2 py-1 text-[0.6875rem] font-semibold text-primary uppercase transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
                onClick={() => {
                  setAmount(baseUnitsToDecimalString(details.assetBalance ?? 0n, assetDecimals));
                  clearTransient();
                }}
                disabled={action.busy || preparing}
              >
                Max
              </button>
            ) : null}
          </div>
        </Field>

        <SlippageField
          id="vault-deposit-slippage"
          value={slippage}
          onChange={(value) => {
            setSlippage(value);
            clearTransient();
          }}
          disabled={action.busy || preparing}
        />

        {prepareError ? (
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <div className="space-y-1">
              <AlertTitle>Simulation failed</AlertTitle>
              <AlertDescription>{prepareError}</AlertDescription>
            </div>
          </Alert>
        ) : null}

        <TransactionOutcome
          phase={action.phase}
          error={action.error}
          successHash={action.successHash}
          successMessage="Deposit confirmed on-chain."
        />

        {!preview ? (
          <Button
            className="w-full"
            onClick={() => void handlePrepare()}
            loading={preparing}
            disabled={action.busy}
          >
            {!preparing ? <Download className="size-4" aria-hidden="true" /> : null}
            {preparing ? 'Simulating deposit…' : 'Simulate deposit'}
          </Button>
        ) : (
          <div className="space-y-4 rounded-lg border border-primary/25 bg-primary/5 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Coins className="size-4 text-primary" aria-hidden="true" />
                Review simulated deposit
              </p>
              <Badge variant="outline">Not yet signed</Badge>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">You deposit</span>
                <span className="font-numeric font-medium">
                  {formatTokenUnits(preview.amountBase, assetDecimals, { symbol: assetSymbol })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Simulated shares received</span>
                <span className="font-numeric font-medium">
                  {formatTokenUnits(preview.simulatedShares, details.shareDecimals, {
                    symbol: shareSymbol,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Minimum shares (slippage guard)</span>
                <span className="font-numeric font-medium">
                  {formatTokenUnits(preview.minShares, details.shareDecimals, {
                    symbol: shareSymbol,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Resulting share balance</span>
                <span className="font-numeric font-medium">
                  {formatTokenUnits(
                    (details.userShares ?? 0n) + preview.simulatedShares,
                    details.shareDecimals,
                    { symbol: shareSymbol },
                  )}
                </span>
              </div>
              <FeeRow stroops={preview.estimatedFeeStroops} />
            </div>
            <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
              Simulation result is an estimate against the latest ledger. The transaction is only
              complete after Freighter signs it, the network includes it, and RPC reports SUCCESS.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="sm:flex-1"
                onClick={clearTransient}
                disabled={action.busy}
              >
                Cancel
              </Button>
              <Button
                className="sm:flex-1"
                loading={action.busy}
                onClick={() => {
                  if (!wallet.signerAddress || !preview) {
                    return;
                  }
                  void action.signAndSubmit(preview.preparedXdr, wallet.signerAddress, () => {
                    setPreview(null);
                    setAmount('');
                  });
                }}
              >
                {action.phase === 'signing'
                  ? 'Waiting for Freighter…'
                  : action.phase === 'submitting'
                    ? 'Submitting & confirming…'
                    : 'Sign & submit deposit'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </SignerGate>
  );
}

function WithdrawForm({
  details,
  vaultId,
  wallet,
}: {
  details: OnChainVaultDetails;
  vaultId: string;
  wallet: WalletConnection;
}) {
  const assetSymbol = details.rawAssetSymbol ?? 'asset';
  const shareSymbol = details.shareSymbol ?? 'shares';
  const shareDecimals = details.shareDecimals;
  const assetDecimals = details.assetDecimals;
  const action = useOnChainAction();
  const availableShares = details.userShares;

  const [sharesInput, setSharesInput] = useState('');
  const [slippage, setSlippage] = useState('50');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [preview, setPreview] = useState<{
    preparedXdr: string;
    estimatedFeeStroops: string;
    sharesBurned: bigint;
    simulatedAssetsOut: bigint;
    minAssetsOut: bigint;
  } | null>(null);

  function clearTransient() {
    setPreview(null);
    setFieldError(null);
    setPrepareError(null);
    action.reset();
  }

  async function handlePrepare() {
    if (!wallet.signerAddress || action.busy || preparing || availableShares === null) {
      return;
    }
    const parsed = parseAmountInput(sharesInput, shareDecimals, shareSymbol);
    if (parsed.error || parsed.value === null) {
      setFieldError(parsed.error);
      return;
    }
    if (parsed.value > availableShares) {
      setFieldError(
        `You only hold ${formatTokenUnits(availableShares, shareDecimals, { symbol: shareSymbol })}.`,
      );
      return;
    }
    const estimate = estimateWithdrawAssets(
      parsed.value,
      details.info.totalAssets,
      details.info.totalShares,
    );
    if (estimate <= 0n) {
      setFieldError(
        'Withdrawing these shares would return zero assets at the current share price.',
      );
      return;
    }
    const slippageBps = Number.parseInt(slippage, 10);
    const minAssetsOut = computeMinAmount(estimate, slippageBps);
    setPreparing(true);
    setPrepareError(null);
    setFieldError(null);
    action.reset();
    try {
      const prepared = await prepareWithdrawAction({
        vaultId,
        userAddress: wallet.signerAddress,
        shares: parsed.value,
        minAssetsOut,
      });
      setPreview({
        preparedXdr: prepared.preparedXdr,
        estimatedFeeStroops: prepared.estimatedFeeStroops,
        sharesBurned: prepared.sharesBurned,
        simulatedAssetsOut: prepared.expectedAssetsOut,
        minAssetsOut,
      });
    } catch (caught) {
      setPrepareError(actionErrorMessage(caught));
    } finally {
      setPreparing(false);
    }
  }

  let body: ReactNode;
  if (availableShares === null) {
    body = (
      <Alert variant="warning">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Share balance unavailable</AlertTitle>
          <AlertDescription>
            Your share balance could not be read from the vault contract. Refresh the page and try
            again before withdrawing.
          </AlertDescription>
        </div>
      </Alert>
    );
  } else if (availableShares === 0n) {
    body = (
      <Alert variant="info">
        <Info aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>No shares to withdraw</AlertTitle>
          <AlertDescription>
            This wallet holds zero {shareSymbol} shares in the vault. Deposit first to receive
            shares.
          </AlertDescription>
        </div>
      </Alert>
    );
  } else {
    body = (
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Redeem {shareSymbol} shares for the underlying {assetSymbol} at the current pro-rata
          value. Withdrawals remain available even when deposits are paused.
        </p>

        <Field
          id="vault-withdraw-shares"
          label={`Shares to redeem (${shareSymbol})`}
          required
          error={fieldError ?? undefined}
          hint={`Available: ${formatTokenUnits(availableShares, shareDecimals, { symbol: shareSymbol })}`}
        >
          <div className="relative">
            <Input
              id="vault-withdraw-shares"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={sharesInput}
              onChange={(event) => {
                setSharesInput(event.target.value);
                clearTransient();
              }}
              disabled={action.busy || preparing}
              className="pr-16"
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={
                fieldError
                  ? 'vault-withdraw-shares-error vault-withdraw-shares-hint'
                  : 'vault-withdraw-shares-hint'
              }
            />
            <button
              type="button"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded px-2 py-1 text-[0.6875rem] font-semibold text-primary uppercase transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
              onClick={() => {
                setSharesInput(baseUnitsToDecimalString(availableShares, shareDecimals));
                clearTransient();
              }}
              disabled={action.busy || preparing}
            >
              Max
            </button>
          </div>
        </Field>

        <SlippageField
          id="vault-withdraw-slippage"
          value={slippage}
          onChange={(value) => {
            setSlippage(value);
            clearTransient();
          }}
          disabled={action.busy || preparing}
        />

        {prepareError ? (
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <div className="space-y-1">
              <AlertTitle>Simulation failed</AlertTitle>
              <AlertDescription>{prepareError}</AlertDescription>
            </div>
          </Alert>
        ) : null}

        <TransactionOutcome
          phase={action.phase}
          error={action.error}
          successHash={action.successHash}
          successMessage="Withdrawal confirmed on-chain."
        />

        {!preview ? (
          <Button
            className="w-full"
            onClick={() => void handlePrepare()}
            loading={preparing}
            disabled={action.busy}
          >
            {!preparing ? <ArrowUpRight className="size-4" aria-hidden="true" /> : null}
            {preparing ? 'Simulating withdrawal…' : 'Simulate withdrawal'}
          </Button>
        ) : (
          <div className="space-y-4 rounded-lg border border-primary/25 bg-primary/5 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Coins className="size-4 text-primary" aria-hidden="true" />
                Review simulated withdrawal
              </p>
              <Badge variant="outline">Not yet signed</Badge>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Shares burned</span>
                <span className="font-numeric font-medium">
                  {formatTokenUnits(preview.sharesBurned, shareDecimals, { symbol: shareSymbol })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Simulated assets out</span>
                <span className="font-numeric font-medium">
                  {formatTokenUnits(preview.simulatedAssetsOut, assetDecimals, {
                    symbol: assetSymbol,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Minimum assets out (slippage guard)</span>
                <span className="font-numeric font-medium">
                  {formatTokenUnits(preview.minAssetsOut, assetDecimals, { symbol: assetSymbol })}
                </span>
              </div>
              <FeeRow stroops={preview.estimatedFeeStroops} />
            </div>
            <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
              If the vault must recall assets from strategies, the final amount can differ. The
              minimum protects you from receiving less than the simulated amount minus tolerance.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="sm:flex-1"
                onClick={clearTransient}
                disabled={action.busy}
              >
                Cancel
              </Button>
              <Button
                className="sm:flex-1"
                loading={action.busy}
                onClick={() => {
                  if (!wallet.signerAddress || !preview) {
                    return;
                  }
                  void action.signAndSubmit(preview.preparedXdr, wallet.signerAddress, () => {
                    setPreview(null);
                    setSharesInput('');
                  });
                }}
              >
                {action.phase === 'signing'
                  ? 'Waiting for Freighter…'
                  : action.phase === 'submitting'
                    ? 'Submitting & confirming…'
                    : 'Sign & submit withdrawal'}
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <SignerGate wallet={wallet} vaultId={vaultId}>
      {body}
    </SignerGate>
  );
}

function ClaimPanel({
  details,
  vaultId,
  wallet,
}: {
  details: OnChainVaultDetails;
  vaultId: string;
  wallet: WalletConnection;
}) {
  const action = useOnChainAction();
  const [preparing, setPreparing] = useState(false);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    preparedXdr: string;
    estimatedFeeStroops: string;
    expectedClaim: bigint;
  } | null>(null);

  const rewardSymbol = details.rewardAssetSymbol ?? 'rewards';
  const rewardDecimals = details.rewardAssetDecimals;
  const pool = details.rewardPool;
  const claimable = details.claimable;

  function clearTransient() {
    setPreview(null);
    setPrepareError(null);
    action.reset();
  }

  async function handlePrepare() {
    if (!wallet.signerAddress || action.busy || preparing) {
      return;
    }
    setPreparing(true);
    setPrepareError(null);
    action.reset();
    try {
      const prepared = await prepareClaimAction({
        userAddress: wallet.signerAddress,
        vaultId,
      });
      setPreview({
        preparedXdr: prepared.preparedXdr,
        estimatedFeeStroops: prepared.estimatedFeeStroops,
        expectedClaim: prepared.expectedClaim,
      });
    } catch (caught) {
      setPrepareError(actionErrorMessage(caught));
    } finally {
      setPreparing(false);
    }
  }

  if (!pool) {
    return (
      <Alert variant="info">
        <Gift aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>No reward pool is configured for this vault</AlertTitle>
          <AlertDescription>
            The YieldDistributor contract returned no reward pool for this vault address. There is
            nothing to claim.
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  return (
    <SignerGate wallet={wallet} vaultId={vaultId}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
            <p className="text-xs text-muted-foreground">Claimable rewards</p>
            <p className="mt-1 font-numeric text-lg font-semibold">
              {formatTokenUnits(claimable, rewardDecimals, { symbol: rewardSymbol })}
            </p>
            <p className="mt-1 text-[0.6875rem] text-muted-foreground">
              Reward asset{' '}
              <span className="font-mono">
                {pool.rewardAsset === details.info.asset
                  ? (details.rawAssetSymbol ?? 'vault asset')
                  : shortenAddress(pool.rewardAsset, 6, 4)}
              </span>
            </p>
          </div>
          <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
            <p className="text-xs text-muted-foreground">Reward pool</p>
            <p className="mt-1 font-numeric text-lg font-semibold">
              {formatTokenUnits(pool.totalFunded, rewardDecimals, { symbol: rewardSymbol })}
            </p>
            <p className="mt-1 text-[0.6875rem] text-muted-foreground">
              Total funded
              {pool.periodEnd > 0
                ? ` · ends ${formatDateTime(pool.periodEnd * 1000)}`
                : ' · no period end recorded'}
            </p>
          </div>
        </div>

        {claimable <= 0n ? (
          <Alert variant="info">
            <Gift aria-hidden="true" />
            <div className="space-y-1">
              <AlertTitle>Nothing to claim right now</AlertTitle>
              <AlertDescription>
                Your claimable reward balance is zero. Rewards accrue only while a pool is active
                and your wallet holds shares. Claiming with a zero balance is rejected by the
                contract with RewardNothingToClaim.
              </AlertDescription>
            </div>
          </Alert>
        ) : (
          <>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Claiming transfers the accrued reward amount from the YieldDistributor to your wallet.
              The transaction is simulated before signing.
            </p>
            {prepareError ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Simulation failed</AlertTitle>
                  <AlertDescription>{prepareError}</AlertDescription>
                </div>
              </Alert>
            ) : null}
            <TransactionOutcome
              phase={action.phase}
              error={action.error}
              successHash={action.successHash}
              successMessage="Reward claim confirmed on-chain."
            />
            {!preview ? (
              <Button
                className="w-full"
                onClick={() => void handlePrepare()}
                loading={preparing}
                disabled={action.busy}
              >
                {!preparing ? <Gift className="size-4" aria-hidden="true" /> : null}
                {preparing ? 'Simulating claim…' : 'Simulate claim'}
              </Button>
            ) : (
              <div className="space-y-4 rounded-lg border border-primary/25 bg-primary/5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Review simulated claim</p>
                  <Badge variant="outline">Not yet signed</Badge>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Simulated reward payout</span>
                    <span className="font-numeric font-medium">
                      {formatTokenUnits(preview.expectedClaim, rewardDecimals, {
                        symbol: rewardSymbol,
                      })}
                    </span>
                  </div>
                  <FeeRow stroops={preview.estimatedFeeStroops} />
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    variant="outline"
                    className="sm:flex-1"
                    onClick={clearTransient}
                    disabled={action.busy}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="sm:flex-1"
                    loading={action.busy}
                    onClick={() => {
                      if (!wallet.signerAddress || !preview) {
                        return;
                      }
                      void action.signAndSubmit(preview.preparedXdr, wallet.signerAddress, () => {
                        setPreview(null);
                      });
                    }}
                  >
                    {action.phase === 'signing'
                      ? 'Waiting for Freighter…'
                      : action.phase === 'submitting'
                        ? 'Submitting & confirming…'
                        : 'Sign & submit claim'}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </SignerGate>
  );
}

export function VaultActionsPanel({
  details,
  vaultId,
}: {
  details: OnChainVaultDetails;
  vaultId: string;
}) {
  const wallet = useWalletConnection();
  return (
    <Tabs defaultValue="deposit">
      <TabsList>
        <TabsTrigger value="deposit">
          <Download className="size-3.5" aria-hidden="true" />
          Deposit
        </TabsTrigger>
        <TabsTrigger value="withdraw">
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
          Withdraw
        </TabsTrigger>
        <TabsTrigger value="rewards">
          <Gift className="size-3.5" aria-hidden="true" />
          Rewards
        </TabsTrigger>
      </TabsList>
      <TabsContent value="deposit">
        <DepositForm details={details} vaultId={vaultId} wallet={wallet} />
      </TabsContent>
      <TabsContent value="withdraw">
        <WithdrawForm details={details} vaultId={vaultId} wallet={wallet} />
      </TabsContent>
      <TabsContent value="rewards">
        <ClaimPanel details={details} vaultId={vaultId} wallet={wallet} />
      </TabsContent>
    </Tabs>
  );
}
