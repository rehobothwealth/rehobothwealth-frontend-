'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  CheckCircle2,
  CircleAlert,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ConfirmActionDialog } from '@/components/shared/confirm-action-dialog';
import { CopyButton } from '@/components/shared/copy-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { STELLAR_NETWORK, explorerTxUrl } from '@/config/stellar';
import {
  classicPaymentErrorMessage,
  estimateClassicPaymentFeeStroops,
  resolveClassicPaymentAsset,
  sendClassicPayment,
} from '@/features/transactions/classic-payment';
import { extractRiskDenial } from '@/features/transactions/risk';
import { RiskDecisionBlock } from '@/features/transactions/components/risk-decision-block';
import { useWalletConnection } from '@/features/wallet/use-wallet-connection';
import { ApiClientError } from '@/lib/api/client';
import { transactionsApi } from '@/lib/api/endpoints';
import { formatAmount } from '@/lib/formatting/amount';
import { formatDateTime } from '@/lib/formatting/date';
import { ASSET_TYPE_LABELS, networkLabel, transactionTypeLabel } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage, shortenAddress } from '@/lib/utilities/utils';
import { STELLAR_TX_HASH_REGEX } from '@/lib/validation/schemas';
import type { Asset, TransactionRecord, Wallet } from '@/types/api';

interface TransactionDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: TransactionRecord | null;
  assets: Asset[];
  wallets: Wallet[];
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-xs font-medium break-words sm:text-right">{children}</dd>
    </div>
  );
}

function HashValue({ hash }: { hash: string | null }) {
  if (!hash) {
    return <span className="text-muted-foreground">Not recorded</span>;
  }
  const validHash = STELLAR_TX_HASH_REGEX.test(hash);
  return (
    <span className="flex flex-wrap items-center justify-end gap-1.5">
      <span className="font-mono text-[0.6875rem] break-all">{hash}</span>
      <CopyButton value={hash} label="Copy transaction hash" />
      {validHash ? (
        <Button variant="ghost" size="iconSm" asChild>
          <a
            href={explorerTxUrl(hash)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View transaction on Stellar explorer"
            title="View transaction on Stellar explorer"
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </Button>
      ) : null}
    </span>
  );
}

export function TransactionDetailsDialog({
  open,
  onOpenChange,
  transaction,
  assets,
  wallets,
}: TransactionDetailsDialogProps) {
  const queryClient = useQueryClient();
  const wallet = useWalletConnection();
  const [confirmingAuthorize, setConfirmingAuthorize] = useState(false);
  const [denyReasons, setDenyReasons] = useState<string[] | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [hashInput, setHashInput] = useState('');
  const [hashError, setHashError] = useState<string | null>(null);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [classicBusy, setClassicBusy] = useState(false);
  const [classicStage, setClassicStage] = useState<string | null>(null);
  const [classicError, setClassicError] = useState<string | null>(null);
  const [classicNotice, setClassicNotice] = useState<string | null>(null);

  const transactionId = transaction?.id ?? null;

  useEffect(() => {
    if (!open) {
      return;
    }
    /* eslint-disable react-hooks/set-state-in-effect -- reset per-transaction UI state when the dialog opens or switches record */
    setConfirmingAuthorize(false);
    setDenyReasons(null);
    setActionError(null);
    setHashInput('');
    setHashError(null);
    setSubmitNotice(null);
    setCancelOpen(false);
    setDeleteOpen(false);
    setClassicBusy(false);
    setClassicStage(null);
    setClassicError(null);
    setClassicNotice(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, transactionId]);

  function invalidate(id: string) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.transactions });
    void queryClient.invalidateQueries({ queryKey: queryKeys.transaction(id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsOverview });
    void queryClient.invalidateQueries({ queryKey: ['analytics', 'portfolio'] });
  }

  const authorizeMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.authorize(id),
    onSuccess: (updated) => {
      setConfirmingAuthorize(false);
      setDenyReasons(null);
      setActionError(null);
      toast.success('Transaction authorized.');
      invalidate(updated.id);
    },
    onError: (error, id) => {
      if (error instanceof ApiClientError && error.status === 422) {
        const parsed = extractRiskDenial(error.details);
        setDenyReasons(
          parsed?.reasons ?? [
            'The backend deterministic risk engine denied this intent. Review the stored risk decision before retrying.',
          ],
        );
        setConfirmingAuthorize(false);
        toast.error('Denied by the deterministic risk policy.');
        invalidate(id);
        return;
      }
      setActionError(getErrorMessage(error, 'Could not authorize the transaction.'));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.cancel(id),
    onSuccess: (updated) => {
      setCancelOpen(false);
      setActionError(null);
      toast.success('Transaction cancelled.');
      invalidate(updated.id);
    },
    onError: (error) => {
      setActionError(getErrorMessage(error, 'Could not cancel the transaction.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.remove(id),
    onSuccess: (_result, id) => {
      setDeleteOpen(false);
      toast.success('Transaction intent deleted.');
      invalidate(id);
      onOpenChange(false);
    },
    onError: (error) => {
      setActionError(getErrorMessage(error, 'Could not delete the transaction intent.'));
    },
  });

  const reconcileMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.reconcile(id),
    onSuccess: (updated) => {
      setActionError(null);
      if (updated.status === 'CONFIRMED') {
        toast.success('Transaction confirmed on-chain and reconciled.');
      } else if (updated.status === 'FAILED') {
        toast.error(updated.failureReason ?? 'Reconciliation marked the transaction FAILED.');
      } else {
        toast.message(
          'Transaction is still SUBMITTED. No confirmed matching payment was found yet.',
        );
      }
      invalidate(updated.id);
    },
    onError: (error, id) => {
      setActionError(getErrorMessage(error, 'Could not reconcile the transaction.'));
      invalidate(id);
    },
  });

  const submitHashMutation = useMutation({
    mutationFn: async ({ id, hash }: { id: string; hash: string }) => {
      const submitted = await transactionsApi.submit(id, hash);
      try {
        const reconciled = await transactionsApi.reconcile(id);
        return { submitted, reconciled };
      } catch {
        return { submitted, reconciled: null as TransactionRecord | null };
      }
    },
    onSuccess: ({ submitted, reconciled }) => {
      setHashInput('');
      setHashError(null);
      setActionError(null);
      invalidate(submitted.id);
      if (reconciled?.status === 'CONFIRMED') {
        setSubmitNotice(
          `Transaction ${reconciled.stellarTxHash ?? submitted.stellarTxHash} was confirmed on Stellar and reconciled (status CONFIRMED).`,
        );
        toast.success('Transaction confirmed and reconciled.');
      } else if (reconciled?.status === 'FAILED') {
        setSubmitNotice(null);
        setActionError(
          reconciled.failureReason ??
            'The backend reconciled the transaction against Horizon and marked it FAILED.',
        );
        toast.error('Reconciliation marked the transaction FAILED.');
      } else {
        setSubmitNotice(
          `Hash ${submitted.stellarTxHash ?? ''} recorded. Backend status is ${submitted.status}; reconciliation runs asynchronously or can be triggered with Reconcile now.`,
        );
        toast.success('Stellar transaction hash recorded as SUBMITTED.');
      }
    },
    onError: (error) => {
      setSubmitNotice(null);
      setActionError(getErrorMessage(error, 'Could not submit the transaction hash.'));
    },
  });

  if (!transaction) {
    return null;
  }

  const tx = transaction;
  const linkedWallet = tx.walletId
    ? (wallets.find((candidate) => candidate.id === tx.walletId) ?? null)
    : null;
  const sourceAddress = tx.sourceAccount ?? linkedWallet?.address ?? null;
  const isPending = tx.status === 'PENDING';
  const isAuthorized = tx.status === 'AUTHORIZED';
  const isSubmitted = tx.status === 'SUBMITTED';
  const canCancel = tx.status === 'PENDING' || tx.status === 'AUTHORIZED';
  const canDelete = tx.status === 'PENDING';

  const classicResolution =
    isAuthorized && tx.type === 'TRANSFER'
      ? resolveClassicPaymentAsset(tx.assetSymbol, assets)
      : null;
  const memoBytes = new TextEncoder().encode((tx.memo ?? '').trim()).length;
  const memoTooLong = memoBytes > 28;
  const signerIsSource = Boolean(
    wallet.canSign &&
    wallet.signerAddress &&
    sourceAddress &&
    wallet.signerAddress === sourceAddress,
  );
  const classicBlockers: string[] = [];
  if (isAuthorized && tx.type === 'TRANSFER') {
    if (!sourceAddress) {
      classicBlockers.push(
        'No source account is linked to this intent. Cancel this intent and create a new one with a verified source wallet, or attach an externally signed transaction hash below.',
      );
    }
    if (!tx.destinationAccount) {
      classicBlockers.push(
        'No destination Stellar address is recorded on this intent, so a classic payment cannot be built.',
      );
    }
    if (classicResolution && !classicResolution.ok) {
      classicBlockers.push(classicResolution.reason);
    }
    if (memoTooLong) {
      classicBlockers.push(
        `The recorded memo is ${memoBytes} bytes, which exceeds the 28-byte Stellar text memo limit. Remove or shorten the memo via a new intent, or attach a manually signed transaction hash.`,
      );
    }
  }

  async function handleClassicPayment() {
    if (!isAuthorized || tx.type !== 'TRANSFER' || classicBusy) {
      return;
    }
    if (!classicResolution || !classicResolution.ok) {
      return;
    }
    if (!wallet.canSign || !wallet.signerAddress) {
      setClassicError('Connect Freighter with the transaction source account to sign.');
      return;
    }
    if (!sourceAddress || wallet.signerAddress !== sourceAddress) {
      setClassicError(
        'The connected Freighter account does not match the source account recorded on this transaction.',
      );
      return;
    }
    if (!tx.destinationAccount || classicBlockers.length > 0) {
      setClassicError('Resolve the blockers shown above before building the payment.');
      return;
    }
    setClassicError(null);
    setClassicNotice(null);
    setSubmitNotice(null);
    setClassicBusy(true);
    setClassicStage('Building the classic payment…');
    try {
      const receipt = await sendClassicPayment({
        sourceAddress,
        destination: tx.destinationAccount,
        amount: tx.amount,
        asset: classicResolution.asset,
        memo: tx.memo ?? '',
      });
      setClassicStage('Recording the transaction hash with the backend…');
      await transactionsApi.submit(tx.id, receipt.hash);
      setClassicStage('Checking Horizon reconciliation…');
      let reconciled: TransactionRecord | null = null;
      try {
        reconciled = await transactionsApi.reconcile(tx.id);
      } catch {
        reconciled = null;
      }
      invalidate(tx.id);
      if (reconciled?.status === 'CONFIRMED') {
        setClassicNotice(
          `Payment included in Stellar ledger ${receipt.ledger ?? 'unknown'} and reconciled by the backend (status CONFIRMED). Hash ${receipt.hash}.`,
        );
        toast.success('Classic Stellar payment confirmed and reconciled.');
      } else if (reconciled?.status === 'FAILED') {
        setClassicError(
          reconciled.failureReason ??
            `The payment was submitted to Stellar (hash ${receipt.hash}) but backend reconciliation marked it FAILED.`,
        );
        toast.error('Backend reconciliation marked the transaction FAILED.');
      } else {
        setClassicNotice(
          `Payment submitted to Stellar Horizon with hash ${receipt.hash}. The backend recorded the hash; it stays SUBMITTED until reconciliation confirms the matching payment operation.`,
        );
        toast.success('Classic Stellar payment submitted.');
      }
    } catch (error) {
      setClassicError(classicPaymentErrorMessage(error));
    } finally {
      setClassicBusy(false);
      setClassicStage(null);
    }
  }

  function handleManualHashSubmit() {
    const trimmed = hashInput.trim().toLowerCase();
    if (!STELLAR_TX_HASH_REGEX.test(trimmed)) {
      setHashError('Enter the 64-character hexadecimal Stellar transaction hash.');
      return;
    }
    setHashError(null);
    setActionError(null);
    submitHashMutation.mutate({ id: tx.id, hash: trimmed });
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (cancelMutation.isPending || deleteMutation.isPending || classicBusy) {
            return;
          }
          onOpenChange(next);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              {transactionTypeLabel(tx.type)} · {tx.amount} {tx.assetSymbol}
              <Badge
                variant={
                  tx.status === 'CONFIRMED'
                    ? 'success'
                    : tx.status === 'FAILED'
                      ? 'destructive'
                      : tx.status === 'PENDING'
                        ? 'warning'
                        : tx.status === 'AUTHORIZED' || tx.status === 'SUBMITTED'
                          ? 'info'
                          : 'muted'
                }
              >
                {tx.status}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              Backend classic ledger record on Stellar {STELLAR_NETWORK.label}. This pipeline is
              separate from Soroban vault actions on the Vaults page.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border border-border/70 bg-muted/20 px-3 py-1">
              <dl className="divide-y divide-border/60">
                <DetailRow label="Transaction ID">
                  <span className="font-mono text-[0.6875rem]">{tx.id}</span>
                </DetailRow>
                <DetailRow label="Amount">
                  <span className="font-numeric">
                    {formatAmount(tx.amount, { maxFractionDigits: 10 })} {tx.assetSymbol}
                  </span>
                </DetailRow>
                <DetailRow label="Network">{STELLAR_NETWORK.label}</DetailRow>
                <DetailRow label="Source wallet">
                  {sourceAddress ? (
                    <span className="font-mono text-[0.6875rem]">
                      {linkedWallet?.label ? `${linkedWallet.label} · ` : ''}
                      {sourceAddress}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Not linked</span>
                  )}
                </DetailRow>
                <DetailRow label="Destination account">
                  {tx.destinationAccount ? (
                    <span className="font-mono text-[0.6875rem]">{tx.destinationAccount}</span>
                  ) : (
                    <span className="text-muted-foreground">None recorded</span>
                  )}
                </DetailRow>
                <DetailRow label="Memo">
                  {tx.memo ? tx.memo : <span className="text-muted-foreground">None</span>}
                </DetailRow>
                <DetailRow label="Created">{formatDateTime(tx.createdAt)}</DetailRow>
                <DetailRow label="Updated">{formatDateTime(tx.updatedAt)}</DetailRow>
                <DetailRow label="Authorized">
                  {tx.authorizedAt ? (
                    formatDateTime(tx.authorizedAt)
                  ) : (
                    <span className="text-muted-foreground">Not authorized</span>
                  )}
                </DetailRow>
                <DetailRow label="Submitted">
                  {tx.submittedAt ? (
                    formatDateTime(tx.submittedAt)
                  ) : (
                    <span className="text-muted-foreground">Not submitted</span>
                  )}
                </DetailRow>
                <DetailRow label="Reconciled">
                  {tx.reconciledAt ? (
                    formatDateTime(tx.reconciledAt)
                  ) : (
                    <span className="text-muted-foreground">Not reconciled</span>
                  )}
                </DetailRow>
                <DetailRow label="Stellar hash">
                  <HashValue hash={tx.stellarTxHash} />
                </DetailRow>
                {tx.failureReason ? (
                  <DetailRow label="Failure reason">
                    <span className="text-destructive">{tx.failureReason}</span>
                  </DetailRow>
                ) : null}
              </dl>
            </div>

            {denyReasons ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Risk policy denied authorization</AlertTitle>
                  <AlertDescription>
                    <p>
                      The intent remains PENDING. No funds moved and no transaction hash was
                      recorded. The backend stored this risk decision on the record.
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-4">
                      {denyReasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </div>
              </Alert>
            ) : null}

            {actionError ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Action failed</AlertTitle>
                  <AlertDescription>{actionError}</AlertDescription>
                </div>
              </Alert>
            ) : null}

            {submitNotice ? (
              <Alert variant="success">
                <CheckCircle2 aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Stellar hash recorded</AlertTitle>
                  <AlertDescription>{submitNotice}</AlertDescription>
                </div>
              </Alert>
            ) : null}

            {tx.riskDecision ? <RiskDecisionBlock riskDecision={tx.riskDecision} /> : null}

            {isPending ? (
              <div className="space-y-3 rounded-lg border border-border/70 bg-card p-4">
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-primary" aria-hidden="true" />
                  <p className="text-sm font-semibold">Step 1 — Authorize the intent</p>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Authorization sends explicit confirmation to the backend. The deterministic risk
                  engine evaluates this amount against per-action and daily limits. A denial leaves
                  the intent PENDING and records the reasons. Authorization does not move funds.
                </p>
                {confirmingAuthorize ? (
                  <Alert variant="warning">
                    <CircleAlert aria-hidden="true" />
                    <div className="space-y-2">
                      <AlertTitle>Confirm authorization request</AlertTitle>
                      <AlertDescription>
                        The backend will evaluate this {transactionTypeLabel(tx.type).toLowerCase()}{' '}
                        of {tx.amount} {tx.assetSymbol} against your configured risk limits. If
                        allowed, the status becomes AUTHORIZED and you can sign a Stellar
                        transaction next.
                      </AlertDescription>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => authorizeMutation.mutate(tx.id)}
                          loading={authorizeMutation.isPending}
                        >
                          Confirm authorization
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmingAuthorize(false)}
                          disabled={authorizeMutation.isPending}
                        >
                          Not now
                        </Button>
                      </div>
                    </div>
                  </Alert>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => {
                      setActionError(null);
                      setDenyReasons(null);
                      setConfirmingAuthorize(true);
                    }}
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    Authorize transaction
                  </Button>
                )}
              </div>
            ) : null}

            {isAuthorized ? (
              <div className="space-y-3 rounded-lg border border-border/70 bg-card p-4">
                <div className="flex items-center gap-2">
                  <WalletIcon className="size-4 text-primary" aria-hidden="true" />
                  <p className="text-sm font-semibold">Step 2 — Sign and submit on Stellar</p>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  The backend does not build, sign, or submit Stellar transactions. Signing happens
                  locally in Freighter with the source account, then the resulting hash is attached
                  to this intent and reconciled against Stellar Horizon.
                </p>

                {tx.type === 'TRANSFER' ? (
                  <div className="space-y-3">
                    <p className="text-xs font-medium">Classic Stellar payment builder</p>
                    {classicResolution && classicResolution.ok ? (
                      <dl className="space-y-2 rounded-md border border-border/70 bg-muted/25 p-3 text-xs">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">From</span>
                          <span className="font-mono text-[0.6875rem]">
                            {sourceAddress ? shortenAddress(sourceAddress, 8, 6) : 'Not linked'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">To</span>
                          <span className="font-mono text-[0.6875rem]">
                            {tx.destinationAccount
                              ? shortenAddress(tx.destinationAccount, 8, 6)
                              : 'None'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Asset</span>
                          <span className="text-right">
                            {classicResolution.registryAsset.symbol} ·{' '}
                            {ASSET_TYPE_LABELS[classicResolution.registryAsset.assetType]} ·{' '}
                            {networkLabel(classicResolution.registryAsset.network)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Amount</span>
                          <span className="font-numeric font-medium">
                            {tx.amount} {tx.assetSymbol}
                          </span>
                        </div>
                        {classicResolution.registryAsset.issuer ? (
                          <div className="flex items-start justify-between gap-4">
                            <span className="text-muted-foreground">Issuer</span>
                            <span className="font-mono text-[0.6875rem] break-all">
                              {classicResolution.registryAsset.issuer}
                            </span>
                          </div>
                        ) : null}
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Network</span>
                          <span>{STELLAR_NETWORK.label}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Base network fee</span>
                          <span className="font-numeric">
                            {formatAmount(estimateClassicPaymentFeeStroops(), {
                              maxFractionDigits: 7,
                            })}{' '}
                            XLM{' '}
                            <span className="text-muted-foreground">(+ possible surge fee)</span>
                          </span>
                        </div>
                      </dl>
                    ) : null}

                    {classicBlockers.length > 0 ? (
                      <Alert variant="warning">
                        <CircleAlert aria-hidden="true" />
                        <div className="space-y-1">
                          <AlertTitle>Classic payment builder unavailable</AlertTitle>
                          <AlertDescription>
                            <ul className="list-disc space-y-1 pl-4">
                              {classicBlockers.map((blocker) => (
                                <li key={blocker}>{blocker}</li>
                              ))}
                            </ul>
                          </AlertDescription>
                        </div>
                      </Alert>
                    ) : classicResolution && classicResolution.ok ? (
                      wallet.mismatch ? (
                        <Alert variant="destructive">
                          <CircleAlert aria-hidden="true" />
                          <div className="space-y-1">
                            <AlertTitle>Connected wallet does not match your session</AlertTitle>
                            <AlertDescription>
                              Reconnect Freighter with the verified session wallet before signing.
                            </AlertDescription>
                          </div>
                        </Alert>
                      ) : !wallet.canSign ? (
                        <Alert variant="warning">
                          <CircleAlert aria-hidden="true" />
                          <div className="space-y-2">
                            <AlertTitle>Connect Freighter to sign</AlertTitle>
                            <AlertDescription>
                              The payment transaction will be built here and signed in your wallet.
                              Your private key never leaves Freighter.
                            </AlertDescription>
                            <Button size="sm" variant="outline" asChild>
                              <Link
                                href={`/connect-wallet?next=${encodeURIComponent('/transactions')}`}
                              >
                                Connect wallet
                              </Link>
                            </Button>
                          </div>
                        </Alert>
                      ) : !signerIsSource ? (
                        <Alert variant="warning">
                          <CircleAlert aria-hidden="true" />
                          <div className="space-y-2">
                            <AlertTitle>Signer does not match the source account</AlertTitle>
                            <AlertDescription>
                              Freighter is connected as{' '}
                              <span className="font-mono">
                                {shortenAddress(wallet.signerAddress ?? '', 6, 4)}
                              </span>
                              , but this transaction records{' '}
                              <span className="font-mono">
                                {sourceAddress ? shortenAddress(sourceAddress, 6, 4) : 'no source'}
                              </span>{' '}
                              as its source account.
                            </AlertDescription>
                            <Button size="sm" variant="outline" asChild>
                              <Link
                                href={`/connect-wallet?next=${encodeURIComponent('/transactions')}`}
                              >
                                Reconnect this account
                              </Link>
                            </Button>
                          </div>
                        </Alert>
                      ) : (
                        <Button
                          className="w-full sm:w-auto"
                          onClick={() => void handleClassicPayment()}
                          loading={classicBusy}
                        >
                          {classicBusy
                            ? (classicStage ?? 'Submitting classic payment…')
                            : 'Build, sign & submit classic payment'}
                        </Button>
                      )
                    ) : null}
                  </div>
                ) : (
                  <Alert variant="info">
                    <CircleAlert aria-hidden="true" />
                    <div className="space-y-1">
                      <AlertTitle>
                        No automatic builder for {transactionTypeLabel(tx.type)}
                      </AlertTitle>
                      <AlertDescription>
                        The frontend only builds classic Stellar payments for TRANSFER intents. For
                        this type, settle the transaction through the appropriate wallet or contract
                        flow and attach the resulting 64-character transaction hash below.
                      </AlertDescription>
                    </div>
                  </Alert>
                )}

                {classicError ? (
                  <Alert variant="destructive">
                    <CircleAlert aria-hidden="true" />
                    <div className="space-y-1">
                      <AlertTitle>Classic payment did not complete</AlertTitle>
                      <AlertDescription>{classicError}</AlertDescription>
                    </div>
                  </Alert>
                ) : null}
                {classicNotice ? (
                  <Alert variant="success">
                    <CheckCircle2 aria-hidden="true" />
                    <div className="space-y-1">
                      <AlertTitle>Classic payment processed</AlertTitle>
                      <AlertDescription>{classicNotice}</AlertDescription>
                    </div>
                  </Alert>
                ) : null}
              </div>
            ) : null}

            {isAuthorized || isSubmitted ? (
              <div className="space-y-3 rounded-lg border border-border/70 bg-card p-4">
                <p className="text-sm font-semibold">
                  {isSubmitted
                    ? 'Step 3 — Track confirmation'
                    : 'Already signed elsewhere? Attach a transaction hash'}
                </p>
                {isSubmitted ? (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Reconciliation asks the backend to check Stellar Horizon for this exact
                      transaction hash and a matching payment operation. It becomes CONFIRMED only
                      when Horizon verifies a successful matching payment; an unsuccessful or
                      mismatched transaction becomes FAILED.
                    </p>
                    <Button
                      size="sm"
                      onClick={() => reconcileMutation.mutate(tx.id)}
                      loading={reconcileMutation.isPending}
                    >
                      {!reconcileMutation.isPending ? (
                        <RefreshCw className="size-3.5" aria-hidden="true" />
                      ) : null}
                      Reconcile now
                    </Button>
                  </div>
                ) : (
                  <>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      The backend accepts a 64-character hexadecimal hash, marks this intent
                      SUBMITTED, and reconciles it against Horizon. Only attach a hash for a
                      transaction you already signed and submitted to {STELLAR_NETWORK.label}.
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <Input
                          id="transaction-hash-input"
                          aria-label="Stellar transaction hash"
                          placeholder="64-character transaction hash"
                          autoComplete="off"
                          spellCheck={false}
                          className="font-mono text-xs"
                          value={hashInput}
                          onChange={(event) => {
                            setHashInput(event.target.value);
                            setHashError(null);
                          }}
                          disabled={submitHashMutation.isPending}
                          aria-invalid={hashError ? true : undefined}
                        />
                        {hashError ? (
                          <p className="mt-1 text-xs text-destructive">{hashError}</p>
                        ) : null}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleManualHashSubmit}
                        loading={submitHashMutation.isPending}
                      >
                        Submit hash
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ) : null}

            {tx.status === 'CONFIRMED' ? (
              <Alert variant="success">
                <CheckCircle2 aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Confirmed on-chain and reconciled</AlertTitle>
                  <AlertDescription>
                    The backend verified a successful matching payment on Stellar Horizon
                    {tx.reconciledAt ? ` on ${formatDateTime(tx.reconciledAt)}` : ''}.
                  </AlertDescription>
                </div>
              </Alert>
            ) : null}

            {tx.status === 'FAILED' ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Transaction failed</AlertTitle>
                  <AlertDescription>
                    {tx.failureReason ??
                      'The backend reconciliation could not verify a successful matching payment.'}
                    {tx.stellarTxHash ? ' See the recorded hash above.' : ''}
                  </AlertDescription>
                </div>
              </Alert>
            ) : null}

            {tx.status === 'CANCELLED' ? (
              <Alert variant="info">
                <Ban aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Transaction cancelled</AlertTitle>
                  <AlertDescription>
                    This intent was cancelled before submission. No Stellar transaction is
                    associated with it.
                  </AlertDescription>
                </div>
              </Alert>
            ) : null}

            <DialogFooter className="flex-wrap gap-2 sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {canDelete ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setDeleteOpen(true)}
                    disabled={classicBusy || submitHashMutation.isPending}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Delete intent
                  </Button>
                ) : null}
                {canCancel ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCancelOpen(true)}
                    disabled={classicBusy || submitHashMutation.isPending}
                  >
                    <Ban className="size-3.5" aria-hidden="true" />
                    Cancel intent
                  </Button>
                ) : null}
              </div>
              <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this transaction intent?"
        description={
          canCancel
            ? 'The backend will mark this intent CANCELLED. Any Stellar transaction you signed externally with the same funds is not reversed by this action.'
            : ''
        }
        confirmLabel="Cancel intent"
        cancelLabel="Keep intent"
        destructive
        loading={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate(tx.id)}
      />
      <ConfirmActionDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this pending transaction intent?"
        description="The backend deletes PENDING intents permanently. This does not affect any Stellar transaction, because none can be submitted for a deleted intent."
        confirmLabel="Delete intent"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(tx.id)}
      />
    </>
  );
}
