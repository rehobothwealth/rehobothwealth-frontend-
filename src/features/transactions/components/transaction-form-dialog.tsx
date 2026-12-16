'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { Field } from '@/components/shared/field';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { Textarea } from '@/components/ui/textarea';
import { transactionsApi } from '@/lib/api/endpoints';
import { TRANSACTION_TYPE_LABELS } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage } from '@/lib/utilities/utils';
import {
  transactionFormSchema,
  type TransactionFormOutput,
  type TransactionFormValues,
} from '@/lib/validation/schemas';
import type { Asset, TransactionRecord, TransactionType, Wallet } from '@/types/api';

interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assets: Asset[];
  wallets: Wallet[];
  onCreated?: (transaction: TransactionRecord) => void;
}

const NONE_VALUE = '__none__';
const TRANSACTION_TYPES: TransactionType[] = [
  'DEPOSIT',
  'WITHDRAWAL',
  'TRANSFER',
  'TRADE',
  'YIELD_CLAIM',
  'FEE',
  'OTHER',
];

const EMPTY_VALUES: TransactionFormValues = {
  type: 'TRANSFER',
  amount: '',
  assetSymbol: '',
  destinationAccount: '',
  memo: '',
};

export function TransactionFormDialog({
  open,
  onOpenChange,
  assets,
  wallets,
  onCreated,
}: TransactionFormDialogProps) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [walletId, setWalletId] = useState('');

  const verifiedWallets = wallets.filter((wallet) => wallet.verified);
  const activeSymbols = Array.from(
    new Set(assets.filter((asset) => asset.isActive).map((asset) => asset.symbol.toUpperCase())),
  );

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<TransactionFormValues, unknown, TransactionFormOutput>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  const selectedType = useWatch({ control, name: 'type' });

  useEffect(() => {
    if (!open) {
      return;
    }
    /* eslint-disable react-hooks/set-state-in-effect -- reset form state each time the dialog opens */
    setFormError(null);
    setWalletId('');
    reset(EMPTY_VALUES);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (values: TransactionFormOutput) => {
      const destinationAccount = values.destinationAccount.trim();
      const memo = values.memo.trim();
      return transactionsApi.create({
        type: values.type,
        amount: values.amount,
        assetSymbol: values.assetSymbol.toUpperCase(),
        ...(destinationAccount ? { destinationAccount } : {}),
        ...(memo ? { memo } : {}),
        ...(walletId ? { walletId } : {}),
      });
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsOverview });
      if (saved.walletId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      }
      toast.success('Transaction intent created with status PENDING.');
      onOpenChange(false);
      onCreated?.(saved);
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, 'Could not create the transaction intent.'));
    },
  });

  function handleOpenChange(next: boolean) {
    if (!mutation.isPending) {
      onOpenChange(next);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>New transaction intent</DialogTitle>
          <DialogDescription>
            Creates a PENDING backend record. No funds move and nothing is signed until you
            explicitly authorize the intent against the deterministic risk engine and submit a
            Stellar transaction hash.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={handleSubmit((values) => {
            setFormError(null);
            if (values.type === 'TRANSFER' && !values.destinationAccount.trim()) {
              setError('destinationAccount', {
                message: 'Enter the destination Stellar address for a transfer.',
              });
              return;
            }
            mutation.mutate(values);
          })}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="transaction-type" label="Type" required error={errors.type?.message}>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={mutation.isPending}
                  >
                    <SelectTrigger id="transaction-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TRANSACTION_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {TRANSACTION_TYPE_LABELS[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field
              id="transaction-asset"
              label="Asset symbol"
              required
              error={errors.assetSymbol?.message}
              hint={
                activeSymbols.length > 0
                  ? `Registry assets: ${activeSymbols.join(', ')}`
                  : 'No active registry assets are loaded; enter a symbol manually.'
              }
            >
              <Input
                id="transaction-asset"
                placeholder="XLM"
                maxLength={12}
                list="transaction-asset-symbols"
                disabled={mutation.isPending}
                aria-invalid={errors.assetSymbol ? true : undefined}
                aria-describedby={
                  errors.assetSymbol
                    ? 'transaction-asset-error transaction-asset-hint'
                    : 'transaction-asset-hint'
                }
                {...register('assetSymbol')}
              />
              <datalist id="transaction-asset-symbols">
                {activeSymbols.map((symbol) => (
                  <option key={symbol} value={symbol} />
                ))}
              </datalist>
            </Field>
          </div>

          <Field
            id="transaction-amount"
            label="Amount"
            required
            error={errors.amount?.message}
            hint="Positive decimal amount with up to 10 fractional digits. No fiat conversion is applied."
          >
            <Input
              id="transaction-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              disabled={mutation.isPending}
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={
                errors.amount
                  ? 'transaction-amount-error transaction-amount-hint'
                  : 'transaction-amount-hint'
              }
              {...register('amount')}
            />
          </Field>

          <Field
            id="transaction-destination"
            label="Destination Stellar address"
            optionalLabel={selectedType !== 'TRANSFER'}
            error={errors.destinationAccount?.message}
            hint="A classic Stellar transfer needs a funded destination account that can hold the asset."
          >
            <Input
              id="transaction-destination"
              placeholder="G…"
              autoComplete="off"
              spellCheck={false}
              className="font-mono text-xs"
              disabled={mutation.isPending}
              aria-invalid={errors.destinationAccount ? true : undefined}
              aria-describedby={
                errors.destinationAccount
                  ? 'transaction-destination-error transaction-destination-hint'
                  : 'transaction-destination-hint'
              }
              {...register('destinationAccount')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="transaction-wallet"
              label="Source wallet"
              optionalLabel
              hint="Linking a verified wallet records it as the source account for this intent."
            >
              <Select
                value={walletId || NONE_VALUE}
                onValueChange={(value) => setWalletId(value === NONE_VALUE ? '' : value)}
                disabled={mutation.isPending}
              >
                <SelectTrigger id="transaction-wallet">
                  <SelectValue placeholder="No wallet linked" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>No wallet linked</SelectItem>
                  {verifiedWallets.map((wallet) => (
                    <SelectItem key={wallet.id} value={wallet.id}>
                      {wallet.label
                        ? `${wallet.label} · ${wallet.address.slice(0, 6)}…`
                        : `${wallet.address.slice(0, 8)}…${wallet.address.slice(-6)}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field
              id="transaction-memo"
              label="Memo"
              optionalLabel
              error={errors.memo?.message}
              hint="Stored on the backend record. Classic Stellar text memos are limited to 28 bytes."
            >
              <Textarea
                id="transaction-memo"
                rows={2}
                maxLength={256}
                placeholder="Optional note"
                disabled={mutation.isPending}
                aria-invalid={errors.memo ? true : undefined}
                aria-describedby={errors.memo ? 'transaction-memo-error' : undefined}
                {...register('memo')}
              />
            </Field>
          </div>

          {formError ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              Create pending intent
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
