'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck,
  ExternalLink,
  KeyRound,
  Link2,
  RefreshCw,
  ShieldCheck,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { CopyButton } from '@/components/shared/copy-button';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { Field } from '@/components/shared/field';
import { Spinner } from '@/components/shared/loading';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { STELLAR_NETWORK, explorerAccountUrl } from '@/config/stellar';
import { WalletError, signAuthChallenge } from '@/features/wallet/freighter';
import { useWalletConnection } from '@/features/wallet/use-wallet-connection';
import { ApiClientError } from '@/lib/api/client';
import { walletsApi } from '@/lib/api/endpoints';
import { formatDateTime } from '@/lib/formatting/date';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage, shortenAddress } from '@/lib/utilities/utils';
import { stellarPublicKeySchema } from '@/lib/validation/schemas';
import type { Wallet } from '@/types/api';

const registerWalletSchema = z.object({
  address: stellarPublicKeySchema,
  label: z
    .string()
    .trim()
    .max(60, 'Label must be 60 characters or fewer.')
    .optional()
    .or(z.literal('')),
});

type RegisterWalletValues = z.infer<typeof registerWalletSchema>;

export function WalletsSettings() {
  const queryClient = useQueryClient();
  const wallet = useWalletConnection();
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyErrors, setVerifyErrors] = useState<Record<string, string>>({});
  const [registerError, setRegisterError] = useState<string | null>(null);

  const walletsQuery = useQuery({
    queryKey: queryKeys.wallets,
    queryFn: () => walletsApi.list(),
  });

  const form = useForm<RegisterWalletValues>({
    resolver: zodResolver(registerWalletSchema),
    defaultValues: { address: '', label: '' },
  });

  const registerMutation = useMutation({
    mutationFn: (values: RegisterWalletValues) => {
      const label = values.label?.trim();
      return walletsApi.register({
        address: values.address.trim(),
        ...(label ? { label } : {}),
      });
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      form.reset({ address: '', label: '' });
      setRegisterError(null);
      toast.success(
        `Wallet ${shortenAddress(created.address)} registered. Verify ownership to use it for transactions.`,
      );
    },
    onError: (error) => {
      if (error instanceof ApiClientError && error.fieldMessages.length > 0) {
        setRegisterError(error.fieldMessages.join(' '));
      } else {
        setRegisterError(getErrorMessage(error, 'Could not register this wallet address.'));
      }
    },
  });

  function handleRegister(values: RegisterWalletValues) {
    setRegisterError(null);
    registerMutation.mutate(values);
  }

  function fillConnectedAddress() {
    const address = wallet.connectedAddress ?? wallet.sessionWallet?.address;
    if (address) {
      form.setValue('address', address, { shouldValidate: true, shouldDirty: true });
    }
  }

  async function handleVerify(target: Wallet) {
    setVerifyErrors((current) => {
      const next = { ...current };
      delete next[target.id];
      return next;
    });
    if (wallet.status !== 'connected' || !wallet.connectedAddress) {
      setVerifyErrors((current) => ({
        ...current,
        [target.id]: `Connect Freighter on ${STELLAR_NETWORK.label} first, using the wallet address you want to verify.`,
      }));
      return;
    }
    if (wallet.connectedAddress !== target.address) {
      const connectedAddress = wallet.connectedAddress;
      setVerifyErrors((current) => ({
        ...current,
        [target.id]: `The connected Freighter address (${shortenAddress(connectedAddress)}) does not match this wallet record (${shortenAddress(target.address)}). Switch accounts in Freighter or connect the matching wallet.`,
      }));
      return;
    }
    setVerifyingId(target.id);
    try {
      const challenge = await walletsApi.createOwnershipChallenge(target.id);
      const signature = await signAuthChallenge(challenge.message, target.address);
      await walletsApi.verifyOwnership(target.id, {
        challengeId: challenge.challengeId,
        signature,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      void queryClient.invalidateQueries({ queryKey: queryKeys.session });
      toast.success(`Ownership verified for ${shortenAddress(target.address)}.`);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
        toast.info('This wallet is already verified.');
      } else {
        const message =
          error instanceof WalletError
            ? error.message
            : getErrorMessage(error, 'Wallet ownership verification failed.');
        setVerifyErrors((current) => ({ ...current, [target.id]: message }));
      }
    } finally {
      setVerifyingId(null);
    }
  }

  const wallets = walletsQuery.data ?? [];

  return (
    <div className="space-y-4">
      <Alert variant="info">
        <KeyRound aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Wallet records and ownership proof</AlertTitle>
          <AlertDescription>
            Registering an address only creates a backend record. Verifying ownership requests a
            one-time challenge from the backend, asks Freighter to sign it, and sends the signature
            for verification. RehobothWealth never asks for your secret key or recovery phrase and
            never stores private keys in the browser or backend. Ownership verification does not
            move funds or grant spending permission.
          </AlertDescription>
        </div>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Register a Stellar wallet address</CardTitle>
          <CardDescription>
            Add a public Stellar address (G…) to your account. You will verify ownership separately
            before it can be used as a source for transactions or requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleRegister)} className="space-y-4">
            <Field
              id="wallet-address"
              label="Stellar public address"
              required
              error={form.formState.errors.address?.message}
              hint="Public key starting with G. Never paste a secret key or recovery phrase."
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="wallet-address"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="G…"
                  className="font-mono text-xs"
                  aria-invalid={Boolean(form.formState.errors.address)}
                  aria-describedby={
                    form.formState.errors.address
                      ? 'wallet-address-error wallet-address-hint'
                      : 'wallet-address-hint'
                  }
                  {...form.register('address')}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={fillConnectedAddress}
                  disabled={!wallet.connectedAddress && !wallet.sessionWallet?.address}
                >
                  <Link2 className="size-3.5" aria-hidden="true" />
                  Use connected address
                </Button>
              </div>
            </Field>
            <Field
              id="wallet-label"
              label="Label"
              optionalLabel
              error={form.formState.errors.label?.message}
              hint="A short nickname to tell your wallets apart, e.g. “Treasury” or “Test wallet”."
            >
              <Input
                id="wallet-label"
                autoComplete="off"
                placeholder="Primary wallet"
                aria-invalid={Boolean(form.formState.errors.label)}
                aria-describedby={
                  form.formState.errors.label
                    ? 'wallet-label-error wallet-label-hint'
                    : 'wallet-label-hint'
                }
                {...form.register('label')}
              />
            </Field>
            {registerError ? (
              <Alert variant="destructive">
                <AlertDescription>{registerError}</AlertDescription>
              </Alert>
            ) : null}
            <Button type="submit" loading={registerMutation.isPending}>
              {!registerMutation.isPending ? (
                <WalletIcon className="size-4" aria-hidden="true" />
              ) : null}
              Register wallet
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-base">Registered wallets</CardTitle>
            <CardDescription>
              Addresses stored for your account, with ownership verification state.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void walletsQuery.refetch()}
            loading={walletsQuery.isFetching && !walletsQuery.isPending}
          >
            {!(walletsQuery.isFetching && !walletsQuery.isPending) ? (
              <RefreshCw className="size-3.5" aria-hidden="true" />
            ) : null}
            Refresh
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {wallet.mismatch ? (
            <Alert variant="warning">
              <AlertDescription>
                The connected Freighter address {shortenAddress(wallet.connectedAddress ?? '')} does
                not match your session wallet {shortenAddress(wallet.sessionWallet?.address ?? '')}.
                Ownership verification is blocked until the addresses match; you can still register
                the connected address as a separate wallet.
              </AlertDescription>
            </Alert>
          ) : null}

          {walletsQuery.isPending && !walletsQuery.data ? (
            <div className="py-6">
              <Spinner label="Loading wallets…" />
            </div>
          ) : walletsQuery.isError && !walletsQuery.data ? (
            <ErrorState
              title="Could not load wallets"
              error={walletsQuery.error}
              onRetry={() => void walletsQuery.refetch()}
              retrying={walletsQuery.isFetching}
            />
          ) : wallets.length === 0 ? (
            <EmptyState
              compact
              icon={WalletIcon}
              title="No wallets registered"
              description="Register a Stellar public address above to start using backend transaction and request flows."
            />
          ) : (
            wallets.map((item) => {
              const verifying = verifyingId === item.id;
              const isSessionWallet = wallet.sessionWallet?.id === item.id;
              const connectedMatches =
                wallet.status === 'connected' && wallet.connectedAddress === item.address;
              const rowError = verifyErrors[item.id];
              return (
                <div
                  key={item.id}
                  className="space-y-2.5 rounded-xl border border-border/70 bg-background/40 p-3.5"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {item.label || 'Unlabeled wallet'}
                        </span>
                        {item.verified ? (
                          <Badge variant="success">
                            <BadgeCheck aria-hidden="true" />
                            Verified
                          </Badge>
                        ) : (
                          <Badge variant="warning">Unverified</Badge>
                        )}
                        {isSessionWallet ? <Badge variant="outline">Session wallet</Badge> : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/35 py-1 pr-1 pl-2 font-mono text-xs">
                          {shortenAddress(item.address, 8, 6)}
                          <CopyButton
                            value={item.address}
                            label="Copy wallet address"
                            className="size-5"
                          />
                        </span>
                        <Button variant="ghost" size="iconSm" asChild>
                          <a
                            href={explorerAccountUrl(item.address)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${shortenAddress(item.address)} on Stellar explorer`}
                          >
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        </Button>
                      </div>
                      <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
                        {item.verified
                          ? `Ownership verified${item.verifiedAt ? ` on ${formatDateTime(item.verifiedAt)}` : ''}.`
                          : 'Not yet verified. Registering this address does not prove you control it.'}
                      </p>
                    </div>
                    {!item.verified ? (
                      <div className="flex flex-col items-start gap-1 sm:items-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleVerify(item)}
                          loading={verifying}
                          disabled={!connectedMatches && wallet.status === 'connected'}
                        >
                          {!verifying ? (
                            <ShieldCheck className="size-3.5" aria-hidden="true" />
                          ) : null}
                          Verify ownership
                        </Button>
                        {!connectedMatches ? (
                          <p className="max-w-[15rem] text-right text-[0.6875rem] leading-relaxed text-muted-foreground">
                            Connect this exact address in Freighter on {STELLAR_NETWORK.label} to
                            verify.
                          </p>
                        ) : (
                          <p className="max-w-[15rem] text-right text-[0.6875rem] leading-relaxed text-muted-foreground">
                            Freighter will sign a one-time text challenge. No transaction or fee.
                          </p>
                        )}
                      </div>
                    ) : null}
                  </div>
                  {rowError ? (
                    <Alert variant="destructive">
                      <AlertDescription>{rowError}</AlertDescription>
                    </Alert>
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
