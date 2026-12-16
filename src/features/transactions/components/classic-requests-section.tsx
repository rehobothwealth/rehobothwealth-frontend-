'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Ban,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmActionDialog } from '@/components/shared/confirm-action-dialog';
import { CopyButton } from '@/components/shared/copy-button';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { Field } from '@/components/shared/field';
import { Spinner } from '@/components/shared/loading';
import { RiskDecisionBlock } from '@/features/transactions/components/risk-decision-block';
import { extractRiskDenial } from '@/features/transactions/risk';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { STELLAR_NETWORK, explorerTxUrl } from '@/config/stellar';
import { ApiClientError } from '@/lib/api/client';
import {
  assetsApi,
  depositsApi,
  vaultRecordsApi,
  walletsApi,
  withdrawalsApi,
} from '@/lib/api/endpoints';
import { formatDateTime } from '@/lib/formatting/date';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage, shortenAddress } from '@/lib/utilities/utils';
import {
  positiveAmountSchema,
  stellarPublicKeySchema,
  STELLAR_TX_HASH_REGEX,
} from '@/lib/validation/schemas';
import type { Asset, DepositRecord, VaultRecord, Wallet, WithdrawalRecord } from '@/types/api';

type RequestKind = 'deposit' | 'withdrawal';
type RailRecord =
  ({ kind: 'deposit' } & DepositRecord) | ({ kind: 'withdrawal' } & WithdrawalRecord);

const NONE_VALUE = '__none__';

function invalidateRails(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.deposits });
  void queryClient.invalidateQueries({ queryKey: queryKeys.withdrawals });
  void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsOverview });
  void queryClient.invalidateQueries({ queryKey: ['analytics', 'portfolio'] });
}

function RailHash({ hash }: { hash: string | null }) {
  if (!hash) {
    return <span className="text-muted-foreground">Not recorded</span>;
  }
  return (
    <span className="flex flex-wrap items-center justify-end gap-1.5">
      <span className="font-mono text-[0.6875rem] break-all">{hash}</span>
      <CopyButton value={hash} label="Copy transaction hash" />
      {STELLAR_TX_HASH_REGEX.test(hash) ? (
        <Button variant="ghost" size="iconSm" asChild>
          <a
            href={explorerTxUrl(hash)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View transaction on Stellar explorer"
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </Button>
      ) : null}
    </span>
  );
}

function RequestCreateDialog({
  kind,
  open,
  onOpenChange,
  wallets,
  assets,
  vaults,
}: {
  kind: RequestKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallets: Wallet[];
  assets: Asset[];
  vaults: VaultRecord[];
}) {
  const queryClient = useQueryClient();
  const [walletId, setWalletId] = useState('');
  const [assetId, setAssetId] = useState('');
  const [vaultId, setVaultId] = useState('');
  const [amount, setAmount] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [denyReasons, setDenyReasons] = useState<string[] | null>(null);

  const verifiedWallets = wallets.filter((wallet) => wallet.verified);
  const activeAssets = assets.filter((asset) => asset.isActive);

  useEffect(() => {
    if (!open) {
      return;
    }
    /* eslint-disable react-hooks/set-state-in-effect -- reset form fields when the create dialog opens */
    setWalletId(verifiedWallets[0]?.id ?? '');
    setAssetId(activeAssets[0]?.id ?? '');
    setVaultId('');
    setAmount('');
    setDestinationAddress('');
    setFormError(null);
    setDenyReasons(null);
    /* eslint-enable react-hooks/set-state-in-effect */
    // Only reset when the dialog opens, not when query data refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, kind]);

  const mutation = useMutation({
    mutationFn: (payload: {
      walletId: string;
      assetId: string;
      amount: string;
      vaultId?: string;
      destinationAddress?: string;
    }) => {
      if (kind === 'deposit') {
        return depositsApi.create({
          walletId: payload.walletId,
          assetId: payload.assetId,
          amount: payload.amount,
          ...(payload.vaultId ? { vaultId: payload.vaultId } : {}),
        });
      }
      return withdrawalsApi.create({
        walletId: payload.walletId,
        assetId: payload.assetId,
        amount: payload.amount,
        destinationAddress: payload.destinationAddress ?? '',
        ...(payload.vaultId ? { vaultId: payload.vaultId } : {}),
      });
    },
    onSuccess: () => {
      invalidateRails(queryClient);
      toast.success(
        kind === 'deposit'
          ? 'Deposit request created with status PENDING.'
          : 'Withdrawal request created with status PENDING and awaiting authorization.',
      );
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiClientError && error.status === 422) {
        const parsed = extractRiskDenial(error.details);
        setDenyReasons(parsed?.reasons ?? [error.message]);
        return;
      }
      setFormError(
        getErrorMessage(
          error,
          kind === 'deposit'
            ? 'Could not create the deposit request.'
            : 'Could not create the withdrawal request.',
        ),
      );
    },
  });

  function handleSubmit() {
    setFormError(null);
    setDenyReasons(null);
    if (!walletId) {
      setFormError('Select a verified wallet.');
      return;
    }
    if (!assetId) {
      setFormError('Select an active registry asset.');
      return;
    }
    const parsedAmount = positiveAmountSchema.safeParse(amount);
    if (!parsedAmount.success) {
      setFormError(parsedAmount.error.issues[0]?.message ?? 'Enter a valid amount.');
      return;
    }
    if (kind === 'withdrawal') {
      const parsedDestination = stellarPublicKeySchema.safeParse(destinationAddress);
      if (!parsedDestination.success) {
        setFormError(
          parsedDestination.error.issues[0]?.message ?? 'Enter a valid destination address.',
        );
        return;
      }
    }
    mutation.mutate({
      walletId,
      assetId,
      amount: parsedAmount.data,
      ...(vaultId ? { vaultId } : {}),
      ...(kind === 'withdrawal' ? { destinationAddress: destinationAddress.trim() } : {}),
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!mutation.isPending) {
          onOpenChange(next);
        }
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {kind === 'deposit' ? 'New deposit request' : 'New withdrawal request'}
          </DialogTitle>
          <DialogDescription>
            {kind === 'deposit'
              ? 'Creates a PENDING backend deposit request. The backend evaluates deterministic risk policy before recording it. No Stellar transaction is built or submitted.'
              : 'Creates a PENDING backend withdrawal request. It must be explicitly authorized through the risk engine before you can attach a signed Stellar transaction hash.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {verifiedWallets.length === 0 ? (
            <Alert variant="warning">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>No verified wallets available</AlertTitle>
                <AlertDescription>
                  These requests require a verified wallet owned by your account. Verify a wallet in
                  Settings first.
                </AlertDescription>
              </div>
            </Alert>
          ) : null}
          {activeAssets.length === 0 ? (
            <Alert variant="warning">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>No active assets available</AlertTitle>
                <AlertDescription>
                  The backend asset registry returned no active assets to link to this request.
                </AlertDescription>
              </div>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="rail-wallet" label="Verified wallet" required>
              <Select value={walletId} onValueChange={setWalletId} disabled={mutation.isPending}>
                <SelectTrigger id="rail-wallet">
                  <SelectValue placeholder="Select wallet" />
                </SelectTrigger>
                <SelectContent>
                  {verifiedWallets.map((wallet) => (
                    <SelectItem key={wallet.id} value={wallet.id}>
                      {wallet.label ?? shortenAddress(wallet.address, 6, 4)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="rail-asset" label="Asset" required>
              <Select value={assetId} onValueChange={setAssetId} disabled={mutation.isPending}>
                <SelectTrigger id="rail-asset">
                  <SelectValue placeholder="Select asset" />
                </SelectTrigger>
                <SelectContent>
                  {activeAssets.map((asset) => (
                    <SelectItem key={asset.id} value={asset.id}>
                      {asset.symbol} · {asset.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field
            id="rail-amount"
            label="Amount"
            required
            hint="Positive decimal with up to 10 fractional digits. No fiat conversion is applied."
          >
            <Input
              id="rail-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              disabled={mutation.isPending}
            />
          </Field>

          {kind === 'withdrawal' ? (
            <Field
              id="rail-destination"
              label="Destination Stellar address"
              required
              hint="Reconciliation on Horizon expects an outbound payment from the wallet to this address."
            >
              <Input
                id="rail-destination"
                placeholder="G…"
                autoComplete="off"
                spellCheck={false}
                className="font-mono text-xs"
                value={destinationAddress}
                onChange={(event) => setDestinationAddress(event.target.value)}
                disabled={mutation.isPending}
              />
            </Field>
          ) : null}

          <Field
            id="rail-vault"
            label="Linked vault record"
            optionalLabel
            hint="Optional link to one of your backend vault records for bookkeeping only."
          >
            <Select
              value={vaultId || NONE_VALUE}
              onValueChange={(value) => setVaultId(value === NONE_VALUE ? '' : value)}
              disabled={mutation.isPending}
            >
              <SelectTrigger id="rail-vault">
                <SelectValue placeholder="No vault linked" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE_VALUE}>No vault linked</SelectItem>
                {vaults.map((vault) => (
                  <SelectItem key={vault.id} value={vault.id}>
                    {vault.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {denyReasons ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Rejected by deterministic risk policy</AlertTitle>
                <AlertDescription>
                  No request was created. Reasons:
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {denyReasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </div>
            </Alert>
          ) : null}
          {formError ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              loading={mutation.isPending}
              disabled={verifiedWallets.length === 0 || activeAssets.length === 0}
            >
              Create pending request
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RequestManageDialog({
  record,
  onOpenChange,
  assets,
  wallets,
  vaults,
}: {
  record: RailRecord | null;
  onOpenChange: (open: boolean) => void;
  assets: Asset[];
  wallets: Wallet[];
  vaults: VaultRecord[];
}) {
  const queryClient = useQueryClient();
  const [hashInput, setHashInput] = useState('');
  const [hashError, setHashError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [denyReasons, setDenyReasons] = useState<string[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmAuthorize, setConfirmAuthorize] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const recordId = record?.id ?? null;
  const recordKind = record?.kind ?? null;

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- reset manage-dialog state when switching records */
    setHashInput('');
    setHashError(null);
    setActionError(null);
    setDenyReasons(null);
    setNotice(null);
    setConfirmAuthorize(false);
    setConfirmCancel(false);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [recordId, recordKind]);

  const authorizeMutation = useMutation({
    mutationFn: (id: string) => withdrawalsApi.authorize(id),
    onSuccess: () => {
      setConfirmAuthorize(false);
      setDenyReasons(null);
      setActionError(null);
      toast.success('Withdrawal authorized.');
      invalidateRails(queryClient);
    },
    onError: (error) => {
      setConfirmAuthorize(false);
      if (error instanceof ApiClientError && error.status === 422) {
        const parsed = extractRiskDenial(error.details);
        setDenyReasons(parsed?.reasons ?? [error.message]);
        toast.error('Denied by the deterministic risk policy.');
        invalidateRails(queryClient);
        return;
      }
      setActionError(getErrorMessage(error, 'Could not authorize the withdrawal.'));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (target: RailRecord) =>
      target.kind === 'deposit' ? depositsApi.cancel(target.id) : withdrawalsApi.cancel(target.id),
    onSuccess: () => {
      setConfirmCancel(false);
      setActionError(null);
      toast.success('Request cancelled.');
      invalidateRails(queryClient);
    },
    onError: (error) => {
      setConfirmCancel(false);
      setActionError(getErrorMessage(error, 'Could not cancel the request.'));
    },
  });

  const reconcileMutation = useMutation({
    mutationFn: (target: RailRecord) =>
      target.kind === 'deposit'
        ? depositsApi.reconcile(target.id)
        : withdrawalsApi.reconcile(target.id),
    onSuccess: (updated) => {
      setActionError(null);
      if (updated.status === 'CONFIRMED') {
        toast.success('Request confirmed on-chain and reconciled.');
      } else if (updated.status === 'FAILED') {
        toast.error(updated.failureReason ?? 'Reconciliation marked the request FAILED.');
      } else {
        toast.message('Request is still SUBMITTED. No confirmed matching payment was found yet.');
      }
      invalidateRails(queryClient);
    },
    onError: (error) => {
      setActionError(getErrorMessage(error, 'Could not reconcile the request.'));
      invalidateRails(queryClient);
    },
  });

  const submitHashMutation = useMutation({
    mutationFn: async ({ target, hash }: { target: RailRecord; hash: string }) => {
      const submitted =
        target.kind === 'deposit'
          ? await depositsApi.submit(target.id, hash)
          : await withdrawalsApi.submit(target.id, hash);
      try {
        const reconciled =
          target.kind === 'deposit'
            ? await depositsApi.reconcile(target.id)
            : await withdrawalsApi.reconcile(target.id);
        return { submitted, reconciled };
      } catch {
        return { submitted, reconciled: null };
      }
    },
    onSuccess: ({ submitted, reconciled }) => {
      setHashInput('');
      setHashError(null);
      setActionError(null);
      invalidateRails(queryClient);
      if (reconciled?.status === 'CONFIRMED') {
        setNotice(
          `Hash ${reconciled.stellarTxHash ?? submitted.stellarTxHash} verified on Stellar Horizon and reconciled (status CONFIRMED).`,
        );
        toast.success('Request confirmed and reconciled.');
      } else if (reconciled?.status === 'FAILED') {
        setNotice(null);
        setActionError(
          reconciled.failureReason ??
            'The backend reconciled the request against Horizon and marked it FAILED.',
        );
        toast.error('Reconciliation marked the request FAILED.');
      } else {
        setNotice(
          `Hash ${submitted.stellarTxHash ?? ''} recorded. Backend status is ${submitted.status}; reconciliation runs asynchronously or can be triggered with Reconcile now.`,
        );
        toast.success('Stellar transaction hash recorded as SUBMITTED.');
      }
    },
    onError: (error) => {
      setNotice(null);
      setActionError(getErrorMessage(error, 'Could not submit the transaction hash.'));
    },
  });

  if (!record) {
    return null;
  }

  const active = record;
  const asset = assets.find((candidate) => candidate.id === active.assetId) ?? null;
  const wallet = wallets.find((candidate) => candidate.id === active.walletId) ?? null;
  const vault = active.vaultId
    ? (vaults.find((candidate) => candidate.id === active.vaultId) ?? null)
    : null;
  const destinationAddress = active.kind === 'withdrawal' ? active.destinationAddress : null;
  const authorizedAt = active.kind === 'withdrawal' ? active.authorizedAt : null;

  const isPending = active.status === 'PENDING';
  const isAuthorized = active.status === 'AUTHORIZED';
  const isSubmitted = active.status === 'SUBMITTED';
  const canAttachHash = active.kind === 'deposit' ? isPending : isAuthorized;
  const canAuthorize = active.kind === 'withdrawal' && isPending;
  const canCancel = active.kind === 'deposit' ? isPending : isPending || isAuthorized;

  function handleAttachHash() {
    const trimmed = hashInput.trim().toLowerCase();
    if (!STELLAR_TX_HASH_REGEX.test(trimmed)) {
      setHashError('Enter the 64-character hexadecimal Stellar transaction hash.');
      return;
    }
    setHashError(null);
    setActionError(null);
    submitHashMutation.mutate({ target: active, hash: trimmed });
  }

  return (
    <>
      <Dialog
        open={Boolean(record)}
        onOpenChange={(next) => {
          if (
            authorizeMutation.isPending ||
            cancelMutation.isPending ||
            submitHashMutation.isPending
          ) {
            return;
          }
          onOpenChange(next);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              {active.kind === 'deposit' ? 'Deposit request' : 'Withdrawal request'} ·{' '}
              {active.amount} {asset?.symbol ?? 'units'}
              <Badge
                variant={
                  active.status === 'CONFIRMED'
                    ? 'success'
                    : active.status === 'FAILED'
                      ? 'destructive'
                      : active.status === 'PENDING'
                        ? 'warning'
                        : active.status === 'AUTHORIZED' || active.status === 'SUBMITTED'
                          ? 'info'
                          : 'muted'
                }
              >
                {active.status}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              Backend classic {active.kind} request on Stellar {STELLAR_NETWORK.label}. The backend
              does not build, sign, or submit the Stellar transaction; it records the hash and
              reconciles it against Horizon.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <dl className="divide-y divide-border/60 rounded-lg border border-border/70 bg-muted/20 px-3">
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Request ID</dt>
                <dd className="font-mono text-[0.6875rem] break-all">{active.id}</dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Amount</dt>
                <dd className="font-numeric text-xs font-medium">
                  {active.amount} {asset?.symbol ?? 'units'}
                  {asset ? (
                    <span className="ml-1 font-sans text-muted-foreground">
                      ({asset.name}, {asset.network})
                    </span>
                  ) : null}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Wallet</dt>
                <dd className="text-xs font-medium">
                  {wallet ? (
                    <span className="font-mono text-[0.6875rem]">
                      {wallet.label ? `${wallet.label} · ` : ''}
                      {wallet.address}
                    </span>
                  ) : (
                    <span className="font-mono text-[0.6875rem]">{active.walletId}</span>
                  )}
                </dd>
              </div>
              {destinationAddress ? (
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="text-xs text-muted-foreground">Destination</dt>
                  <dd className="font-mono text-[0.6875rem] break-all">{destinationAddress}</dd>
                </div>
              ) : null}
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Linked vault record</dt>
                <dd className="text-xs font-medium">
                  {vault ? vault.name : active.vaultId ? active.vaultId : 'None'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Created</dt>
                <dd className="text-xs font-medium">{formatDateTime(active.createdAt)}</dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Authorized</dt>
                <dd className="text-xs font-medium">
                  {authorizedAt ? formatDateTime(authorizedAt) : 'Not authorized'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Submitted</dt>
                <dd className="text-xs font-medium">
                  {active.submittedAt ? formatDateTime(active.submittedAt) : 'Not submitted'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Reconciled</dt>
                <dd className="text-xs font-medium">
                  {active.reconciledAt ? formatDateTime(active.reconciledAt) : 'Not reconciled'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-xs text-muted-foreground">Stellar hash</dt>
                <dd className="min-w-0">
                  <RailHash hash={active.stellarTxHash} />
                </dd>
              </div>
              {active.failureReason ? (
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="text-xs text-muted-foreground">Failure reason</dt>
                  <dd className="text-xs font-medium text-destructive">{active.failureReason}</dd>
                </div>
              ) : null}
            </dl>

            {denyReasons ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Risk policy denied authorization</AlertTitle>
                  <AlertDescription>
                    <p>The request remains PENDING. No funds moved.</p>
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

            {notice ? (
              <Alert variant="success">
                <CheckCircle2 aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Stellar hash recorded</AlertTitle>
                  <AlertDescription>{notice}</AlertDescription>
                </div>
              </Alert>
            ) : null}

            {active.riskDecision ? <RiskDecisionBlock riskDecision={active.riskDecision} /> : null}

            {canAuthorize ? (
              <div className="space-y-3 rounded-lg border border-border/70 bg-card p-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                  <p className="text-sm font-semibold">Authorize withdrawal</p>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Withdrawals must be explicitly authorized. The deterministic risk engine evaluates
                  the amount against your limits and records its decision. Authorization does not
                  move funds or build a transaction.
                </p>
                <Button
                  size="sm"
                  onClick={() => {
                    setConfirmAuthorize(true);
                    setActionError(null);
                    setDenyReasons(null);
                  }}
                >
                  Authorize withdrawal
                </Button>
              </div>
            ) : null}

            {canAttachHash ? (
              <div className="space-y-3 rounded-lg border border-border/70 bg-card p-4">
                <p className="text-sm font-semibold">Attach a signed Stellar transaction hash</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {active.kind === 'deposit'
                    ? 'Sign and submit an incoming payment to the wallet above on Stellar, then attach its 64-character transaction hash. Horizon reconciliation verifies a matching incoming payment to the owned wallet.'
                    : 'Sign and submit an outbound payment from the wallet above to the destination on Stellar, then attach its 64-character transaction hash. Horizon reconciliation verifies a matching outbound payment.'}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <Input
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
                    onClick={handleAttachHash}
                    loading={submitHashMutation.isPending}
                  >
                    Submit hash
                  </Button>
                </div>
              </div>
            ) : null}

            {isSubmitted ? (
              <div className="space-y-3 rounded-lg border border-border/70 bg-card p-4">
                <p className="text-sm font-semibold">Track confirmation</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Reconciliation asks the backend to check Stellar Horizon for this hash and a
                  matching payment operation. It becomes CONFIRMED only when Horizon verifies the
                  matching successful payment; an unverifiable or unsuccessful transaction becomes
                  FAILED.
                </p>
                <Button
                  size="sm"
                  onClick={() => reconcileMutation.mutate(active)}
                  loading={reconcileMutation.isPending}
                >
                  {!reconcileMutation.isPending ? (
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                  ) : null}
                  Reconcile now
                </Button>
              </div>
            ) : null}

            {active.status === 'CONFIRMED' ? (
              <Alert variant="success">
                <CheckCircle2 aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Confirmed on-chain and reconciled</AlertTitle>
                  <AlertDescription>
                    The backend verified a successful matching payment on Stellar Horizon
                    {active.reconciledAt ? ` on ${formatDateTime(active.reconciledAt)}` : ''}.
                  </AlertDescription>
                </div>
              </Alert>
            ) : null}

            {active.status === 'FAILED' ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Request failed</AlertTitle>
                  <AlertDescription>
                    {active.failureReason ??
                      'The backend reconciliation could not verify a successful matching payment.'}
                  </AlertDescription>
                </div>
              </Alert>
            ) : null}

            {active.status === 'CANCELLED' ? (
              <Alert variant="info">
                <Ban aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Request cancelled</AlertTitle>
                  <AlertDescription>
                    This request was cancelled before confirmation. No further action is available.
                  </AlertDescription>
                </div>
              </Alert>
            ) : null}

            <DialogFooter className="flex-wrap gap-2 sm:justify-between">
              <div>
                {canCancel ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmCancel(true)}
                    disabled={submitHashMutation.isPending || authorizeMutation.isPending}
                  >
                    <Ban className="size-3.5" aria-hidden="true" />
                    Cancel request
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
        open={confirmAuthorize}
        onOpenChange={setConfirmAuthorize}
        title="Authorize this withdrawal?"
        description="The backend deterministic risk engine will evaluate this request against your limits. If allowed, status becomes AUTHORIZED and you can attach a signed Stellar transaction hash. No funds move yet."
        confirmLabel="Confirm authorization"
        loading={authorizeMutation.isPending}
        onConfirm={() => {
          if (active.kind === 'withdrawal') {
            authorizeMutation.mutate(active.id);
          }
        }}
      />
      <ConfirmActionDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel this request?"
        description="The backend marks the request CANCELLED. Any Stellar transaction you signed externally is not reversed by this action."
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        destructive
        loading={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate(active)}
      />
    </>
  );
}

export function ClassicRequestsSection() {
  const [activeTab, setActiveTab] = useState<RequestKind>('deposit');
  const [createKind, setCreateKind] = useState<RequestKind | null>(null);
  const [managed, setManaged] = useState<RailRecord | null>(null);

  const depositsQuery = useQuery({
    queryKey: queryKeys.deposits,
    queryFn: ({ signal }) => depositsApi.list(signal),
  });
  const withdrawalsQuery = useQuery({
    queryKey: queryKeys.withdrawals,
    queryFn: ({ signal }) => withdrawalsApi.list(signal),
  });
  const walletsQuery = useQuery({
    queryKey: queryKeys.wallets,
    queryFn: () => walletsApi.list(),
  });
  const assetsQuery = useQuery({
    queryKey: queryKeys.assets(),
    queryFn: ({ signal }) => assetsApi.list({}, signal),
  });
  const vaultsQuery = useQuery({
    queryKey: queryKeys.vaultRecords,
    queryFn: ({ signal }) => vaultRecordsApi.list(signal),
  });

  const deposits = useMemo(
    () => (depositsQuery.data ?? []).map((record) => ({ kind: 'deposit' as const, ...record })),
    [depositsQuery.data],
  );
  const withdrawals = useMemo(
    () =>
      (withdrawalsQuery.data ?? []).map((record) => ({
        kind: 'withdrawal' as const,
        ...record,
      })),
    [withdrawalsQuery.data],
  );

  const assets = assetsQuery.data ?? [];
  const wallets = walletsQuery.data ?? [];
  const vaults = vaultsQuery.data ?? [];

  const activeRecord = useMemo(() => {
    if (!managed) {
      return null;
    }
    const list = managed.kind === 'deposit' ? deposits : withdrawals;
    return list.find((item) => item.id === managed.id) ?? managed;
  }, [managed, deposits, withdrawals]);

  const assetMap = new Map(assets.map((asset) => [asset.id, asset]));

  function refresh() {
    void depositsQuery.refetch();
    void withdrawalsQuery.refetch();
    void walletsQuery.refetch();
    void assetsQuery.refetch();
    void vaultsQuery.refetch();
  }

  const isRefreshing =
    depositsQuery.isFetching ||
    withdrawalsQuery.isFetching ||
    walletsQuery.isFetching ||
    assetsQuery.isFetching;

  function renderList(kind: RequestKind) {
    const query = kind === 'deposit' ? depositsQuery : withdrawalsQuery;
    const records: RailRecord[] = kind === 'deposit' ? deposits : withdrawals;
    if (query.isPending && !query.data) {
      return (
        <div className="py-10">
          <Spinner label={`Loading ${kind} requests…`} />
        </div>
      );
    }
    if (query.isError && !query.data) {
      return (
        <ErrorState
          title={`Could not load ${kind} requests`}
          error={query.error}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      );
    }
    if (records.length === 0) {
      return (
        <EmptyState
          icon={kind === 'deposit' ? ArrowDownToLine : ArrowUpFromLine}
          title={kind === 'deposit' ? 'No deposit requests yet' : 'No withdrawal requests yet'}
          description={
            kind === 'deposit'
              ? 'Create a backend deposit request to track an incoming Stellar payment and reconcile it against Horizon.'
              : 'Create a backend withdrawal request, authorize it through the risk engine, and reconcile its signed Stellar payment.'
          }
          action={
            <Button size="sm" onClick={() => setCreateKind(kind)}>
              <Plus className="size-4" aria-hidden="true" />
              {kind === 'deposit' ? 'New deposit request' : 'New withdrawal request'}
            </Button>
          }
        />
      );
    }
    return (
      <TableWrapper className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Wallet / destination</TableHead>
              <TableHead>Stellar hash</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((record) => {
              const asset = record.assetId ? assetMap.get(record.assetId) : undefined;
              const destination = record.kind === 'withdrawal' ? record.destinationAddress : null;
              return (
                <TableRow key={`${record.kind}-${record.id}`}>
                  <TableCell className="font-numeric">
                    {record.amount} {asset?.symbol ?? 'units'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        record.status === 'CONFIRMED'
                          ? 'success'
                          : record.status === 'FAILED'
                            ? 'destructive'
                            : record.status === 'PENDING'
                              ? 'warning'
                              : record.status === 'AUTHORIZED' || record.status === 'SUBMITTED'
                                ? 'info'
                                : 'muted'
                      }
                    >
                      {record.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-[0.625rem] text-muted-foreground">
                      {destination ?? record.walletId}
                    </span>
                  </TableCell>
                  <TableCell>
                    {record.stellarTxHash ? (
                      STELLAR_TX_HASH_REGEX.test(record.stellarTxHash) ? (
                        <a
                          href={explorerTxUrl(record.stellarTxHash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[0.6875rem] text-primary underline-offset-4 hover:underline"
                        >
                          {record.stellarTxHash.slice(0, 10)}…
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="font-mono text-[0.6875rem]">
                          {record.stellarTxHash.slice(0, 10)}…
                        </span>
                      )
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(record.createdAt)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <Button variant="outline" size="sm" onClick={() => setManaged(record)}>
                        Manage
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableWrapper>
    );
  }

  return (
    <div className="space-y-4">
      <Alert variant="info">
        <ShieldCheck aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>
            Classic deposit and withdrawal requests are separate from Soroban vaults
          </AlertTitle>
          <AlertDescription>
            Deposits require an incoming classic Stellar payment to the linked wallet; withdrawals
            require explicit authorization followed by an outbound Stellar payment to the recorded
            destination. Reconciling checks Stellar Horizon for a matching payment. On-chain vault
            deposits and withdrawals on the Vaults page are never written to these records.
          </AlertDescription>
        </div>
      </Alert>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {deposits.length} deposit request{deposits.length === 1 ? '' : 's'} · {withdrawals.length}{' '}
          withdrawal request{withdrawals.length === 1 ? '' : 's'}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={refresh} loading={isRefreshing}>
            {!isRefreshing ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
            Refresh
          </Button>
          <Button size="sm" onClick={() => setCreateKind(activeTab)}>
            <Plus className="size-4" aria-hidden="true" />
            {activeTab === 'deposit' ? 'New deposit request' : 'New withdrawal request'}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as RequestKind)}>
        <TabsList>
          <TabsTrigger value="deposit">
            <ArrowDownToLine className="size-3.5" aria-hidden="true" />
            Deposits
          </TabsTrigger>
          <TabsTrigger value="withdrawal">
            <ArrowUpFromLine className="size-3.5" aria-hidden="true" />
            Withdrawals
          </TabsTrigger>
        </TabsList>
        <TabsContent value="deposit">{renderList('deposit')}</TabsContent>
        <TabsContent value="withdrawal">{renderList('withdrawal')}</TabsContent>
      </Tabs>

      <RequestCreateDialog
        kind={createKind ?? 'deposit'}
        open={createKind !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCreateKind(null);
          }
        }}
        wallets={wallets}
        assets={assets}
        vaults={vaults}
      />
      <RequestManageDialog
        record={activeRecord}
        onOpenChange={(open) => {
          if (!open) {
            setManaged(null);
          }
        }}
        assets={assets}
        wallets={wallets}
        vaults={vaults}
      />
    </div>
  );
}
