'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  KeyRound,
  PenLine,
  RadioTower,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { AddressChip } from '@/components/shared/address-chip';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/shared/field';
import { Input } from '@/components/ui/input';
import { STELLAR_NETWORK } from '@/config/stellar';
import { sanitizeNextPath } from '@/features/authentication/redirect';
import { useSessionQuery } from '@/features/authentication/use-session';
import { WalletError, signAuthChallenge } from '@/features/wallet/freighter';
import { authApi } from '@/lib/api/endpoints';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage } from '@/lib/utilities/utils';
import { useWalletStore } from '@/stores/wallet-store';
import type { WalletAuthChallenge } from '@/types/api';

type VerifyStep = 'idle' | 'challenge' | 'signature' | 'verifying' | 'success' | 'error';

const STEP_COPY: Array<{ key: VerifyStep; label: string; icon: typeof KeyRound }> = [
  { key: 'challenge', label: 'Request one-time challenge', icon: RadioTower },
  { key: 'signature', label: 'Sign challenge in Freighter', icon: PenLine },
  { key: 'verifying', label: 'Verify signature with backend', icon: ShieldCheck },
];

export function VerifyView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const sessionQuery = useSessionQuery();
  const status = useWalletStore((state) => state.status);
  const address = useWalletStore((state) => state.address);
  const walletError = useWalletStore((state) => state.error);

  const [displayName, setDisplayName] = useState('');
  const [step, setStep] = useState<VerifyStep>('idle');
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<WalletAuthChallenge | null>(null);

  const rawNext = searchParams.get('next');
  const nextPath = sanitizeNextPath(rawNext);
  const busy = step === 'challenge' || step === 'signature' || step === 'verifying';

  const stepIndex =
    step === 'challenge'
      ? 0
      : step === 'signature'
        ? 1
        : step === 'verifying' || step === 'success'
          ? 2
          : -1;

  if (sessionQuery.data?.authenticated && step !== 'success') {
    return (
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-primary uppercase">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            Already verified
          </div>
          <CardTitle className="text-xl">Your wallet session is active</CardTitle>
          <CardDescription>
            Continue to your dashboard, or return to the connection page if you want to switch
            wallets.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row">
          <Button asChild className="flex-1">
            <Link href="/dashboard">
              Open dashboard
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="outline" asChild className="flex-1">
            <Link href="/connect-wallet">Wallet connection</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (status !== 'connected' || !address) {
    return (
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex size-10 items-center justify-center rounded-lg border border-warning/30 bg-warning/10 text-warning">
            <CircleAlert className="size-[1.15rem]" aria-hidden="true" />
          </div>
          <CardTitle className="mt-2 text-xl">Connect your wallet first</CardTitle>
          <CardDescription>
            {status === 'network_mismatch'
              ? (walletError ??
                `Freighter must be on ${STELLAR_NETWORK.label} before we can verify wallet ownership.`)
              : 'This verification step needs an active Freighter connection in this browser session.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row">
          <Button asChild className="flex-1">
            <Link href={`/connect-wallet?next=${encodeURIComponent(nextPath)}`}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to wallet connection
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  async function handleVerify() {
    if (!address) {
      return;
    }
    setError(null);
    setStep('challenge');
    try {
      const nextChallenge = await authApi.walletChallenge(address);
      setChallenge(nextChallenge);
      setStep('signature');
      const signature = await signAuthChallenge(nextChallenge.message, address);
      setStep('verifying');
      const trimmedName = displayName.trim();
      const result = await authApi.walletLogin({
        address,
        challengeId: nextChallenge.challengeId,
        signature,
        ...(trimmedName ? { displayName: trimmedName } : {}),
      });
      setStep('success');
      queryClient.setQueryData(queryKeys.session, {
        authenticated: true,
        user: result.user,
        wallet: result.wallet,
      });
      toast.success('Wallet ownership verified. Session started.');
      const hasExplicitNext = Boolean(rawNext);
      if (hasExplicitNext) {
        router.replace(nextPath);
      } else {
        router.replace(result.user.displayName ? '/dashboard' : '/onboarding');
      }
    } catch (caught) {
      const message =
        caught instanceof WalletError
          ? caught.message
          : getErrorMessage(caught, 'Wallet verification failed. Please try again.');
      setError(message);
      setStep('error');
    }
  }

  return (
    <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-[1fr_0.95fr] lg:items-start">
      <div className="space-y-6">
        <div>
          <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-primary uppercase">
            Verify ownership
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-balance sm:text-[2.25rem] sm:leading-tight">
            Sign a message to prove this wallet is yours
          </h1>
          <p className="mt-3 max-w-lg text-[0.9375rem] leading-relaxed text-muted-foreground">
            A wallet address is public. Signing a backend-issued challenge proves you control the
            private key without sharing it. The signature authorizes a login session only — it is
            not a transaction.
          </p>
        </div>
        <div className="rounded-xl border border-border/80 bg-card/80 p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Connected wallet
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <AddressChip address={address} chars={[8, 6]} />
            <Badge variant="success">
              <Check className="size-3" aria-hidden="true" />
              {STELLAR_NETWORK.label}
            </Badge>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            The backend validates the challenge ID, expiry, network, address, and SEP-53 signature
            before issuing a session cookie. No secret key or recovery phrase is requested.
          </p>
        </div>
      </div>

      <Card className="w-full">
        <CardHeader>
          <div className="flex size-10 items-center justify-center rounded-lg border border-primary/15 bg-primary/8 text-primary">
            <KeyRound className="size-[1.15rem]" aria-hidden="true" />
          </div>
          <CardTitle className="mt-2 text-xl">Wallet sign-in</CardTitle>
          <CardDescription>
            Freighter will open a signing prompt showing the exact challenge text. Review it, then
            approve.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field
            id="displayName"
            label="Display name"
            optionalLabel
            hint="Only used if this wallet does not have an account yet. You can leave it blank."
          >
            <Input
              id="displayName"
              name="displayName"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="e.g. Ada L."
              maxLength={100}
              autoComplete="name"
              disabled={busy}
            />
          </Field>

          <ol className="space-y-2 rounded-lg border border-border/70 bg-muted/20 p-3">
            {STEP_COPY.map((item, index) => {
              const Icon = item.icon;
              const complete = stepIndex > index || step === 'success';
              const active = stepIndex === index && busy;
              return (
                <li key={item.key} className="flex items-center gap-2.5 text-xs">
                  <span
                    className={
                      complete
                        ? 'flex size-6 shrink-0 items-center justify-center rounded-full bg-success/15 text-success'
                        : active
                          ? 'flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary'
                          : 'flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground'
                    }
                  >
                    {complete ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Icon className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <span
                    className={
                      complete || active ? 'font-medium text-foreground' : 'text-muted-foreground'
                    }
                  >
                    {item.label}
                  </span>
                </li>
              );
            })}
          </ol>

          {error ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Verification did not complete</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </div>
            </Alert>
          ) : null}

          {challenge ? (
            <details className="rounded-lg border border-border/70 bg-muted/20 px-3.5 py-3 text-xs">
              <summary className="cursor-pointer font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
                View challenge message
              </summary>
              <pre className="scrollbar-thin mt-2 overflow-x-auto font-mono text-[0.6875rem] leading-relaxed whitespace-pre-wrap text-muted-foreground">
                {challenge.message}
              </pre>
            </details>
          ) : null}

          <Button className="w-full" size="lg" onClick={() => void handleVerify()} loading={busy}>
            {!busy ? <PenLine className="size-4" aria-hidden="true" /> : null}
            {step === 'challenge'
              ? 'Requesting challenge…'
              : step === 'signature'
                ? 'Waiting for signature in Freighter…'
                : step === 'verifying'
                  ? 'Verifying signature…'
                  : 'Sign in with wallet'}
          </Button>

          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            Signing this message does not authorize any payment, transfer, or contract call.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
