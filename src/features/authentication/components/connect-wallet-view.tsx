'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  CircleAlert,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { STELLAR_NETWORK } from '@/config/stellar';
import { UNAUTHENTICATED_SESSION, useSessionQuery } from '@/features/authentication/use-session';
import { sanitizeNextPath } from '@/features/authentication/redirect';
import { isFreighterInstalled } from '@/features/wallet/freighter';
import {
  connectFreighterWallet,
  disconnectFreighterWallet,
} from '@/features/wallet/wallet-service';
import { authApi } from '@/lib/api/endpoints';
import { getErrorMessage } from '@/lib/utilities/utils';
import { useWalletStore } from '@/stores/wallet-store';

export function ConnectWalletView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const sessionQuery = useSessionQuery();
  const status = useWalletStore((state) => state.status);
  const address = useWalletStore((state) => state.address);
  const walletError = useWalletStore((state) => state.error);
  const walletNetwork = useWalletStore((state) => state.walletNetwork);

  const [installed, setInstalled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const nextParam = sanitizeNextPath(searchParams.get('next'));
  const reason = searchParams.get('reason');
  const session = sessionQuery.data;

  useEffect(() => {
    let active = true;
    void isFreighterInstalled().then((result) => {
      if (active) {
        setInstalled(result);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleConnect() {
    setBusy(true);
    setLocalError(null);
    try {
      const result = await connectFreighterWallet();
      if (result.ok) {
        router.push(`/verify?next=${encodeURIComponent(nextParam)}`);
      } else if (result.error) {
        setLocalError(result.error);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authApi.logout();
      disconnectFreighterWallet();
      queryClient.clear();
      queryClient.setQueryData(['session'], UNAUTHENTICATED_SESSION);
      router.replace('/');
    } catch (error) {
      setLocalError(getErrorMessage(error, 'Could not sign out. Please try again.'));
    } finally {
      setSigningOut(false);
    }
  }

  const displayError = localError ?? walletError;

  if (session?.authenticated) {
    return (
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-primary uppercase">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            Session active
          </div>
          <CardTitle className="text-xl">You are already verified</CardTitle>
          <CardDescription>
            A signed session is active for{' '}
            <span className="font-medium text-foreground">
              {session.user?.displayName ?? session.user?.email ?? 'your wallet account'}
            </span>
            . Continue to your dashboard or sign out to switch wallets.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {session.wallet ? (
            <div className="rounded-lg border border-border/80 bg-muted/25 px-3.5 py-3 text-xs">
              <span className="text-muted-foreground">Connected wallet</span>
              <p className="mt-1 font-mono break-all text-foreground">{session.wallet.address}</p>
            </div>
          ) : null}
          {displayError ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{displayError}</AlertDescription>
            </Alert>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild className="flex-1">
              <Link href="/dashboard">
                Open dashboard
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleSignOut()}
              loading={signingOut}
              className="flex-1"
            >
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-[1fr_0.95fr] lg:items-start">
      <div className="space-y-6">
        <div>
          <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-primary uppercase">
            Wallet access
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-balance sm:text-[2.25rem] sm:leading-tight">
            Connect Freighter to enter your dashboard
          </h1>
          <p className="mt-3 max-w-lg text-[0.9375rem] leading-relaxed text-muted-foreground">
            RehobothWealth verifies wallet ownership with a signed message before creating a
            session. Your secret key and recovery phrase never leave Freighter.
          </p>
        </div>
        <ol className="space-y-3">
          {[
            {
              title: 'Connect your wallet',
              text: 'Approve access in Freighter and confirm the active Stellar network.',
            },
            {
              title: 'Sign a one-time message',
              text: 'A signature proves ownership. It is not a transaction and moves no funds.',
            },
            {
              title: 'Enter your dashboard',
              text: 'Your session is kept in an httpOnly cookie and never exposed to browser storage.',
            },
          ].map((step, index) => (
            <li
              key={step.title}
              className="flex gap-3.5 rounded-xl border border-border/80 bg-card/80 p-4"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/8 font-mono text-[0.6875rem] font-semibold text-primary">
                0{index + 1}
              </span>
              <div>
                <p className="text-sm font-semibold">{step.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <Card className="w-full">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg border border-primary/15 bg-primary/8 text-primary">
              <Wallet className="size-[1.15rem]" aria-hidden="true" />
            </div>
            <Badge variant="outline" className="gap-1.5">
              <KeyRound className="size-3" aria-hidden="true" />
              Non-custodial
            </Badge>
          </div>
          <CardTitle className="mt-2 text-xl">Connect wallet</CardTitle>
          <CardDescription>
            Active network:{' '}
            <span className="font-medium text-foreground">{STELLAR_NETWORK.label}</span>
            {' · '}
            <span className="font-mono text-xs">{STELLAR_NETWORK.networkPassphrase}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {reason === 'session-expired' ? (
            <Alert variant="warning">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Your session expired</AlertTitle>
                <AlertDescription>
                  Reconnect and sign in again to continue. No pending action was submitted.
                </AlertDescription>
              </div>
            </Alert>
          ) : null}

          {installed === false ? (
            <Alert variant="warning">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-2">
                <AlertTitle>Freighter was not detected</AlertTitle>
                <AlertDescription>
                  Install or enable the Freighter browser extension, then reload this page to
                  connect.
                </AlertDescription>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="outline" size="sm" asChild>
                    <a href="https://www.freighter.app/" target="_blank" rel="noopener noreferrer">
                      Get Freighter
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setInstalled(null);
                      void isFreighterInstalled().then(setInstalled);
                    }}
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    Recheck extension
                  </Button>
                </div>
              </div>
            </Alert>
          ) : null}

          {status === 'network_mismatch' && address ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1.5">
                <AlertTitle>Wrong wallet network</AlertTitle>
                <AlertDescription>
                  {displayError ??
                    `Freighter is on ${walletNetwork ?? 'an unsupported network'}. Switch to ${STELLAR_NETWORK.label} and reconnect.`}
                </AlertDescription>
              </div>
            </Alert>
          ) : null}

          {status !== 'network_mismatch' && displayError ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Connection failed</AlertTitle>
                <AlertDescription>{displayError}</AlertDescription>
              </div>
            </Alert>
          ) : null}

          {status === 'connected' && address ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-success/25 bg-success/8 px-3.5 py-2.5 text-xs text-foreground">
                <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
                Wallet connected and on the correct network.
              </div>
              <Button asChild className="w-full" size="lg">
                <Link href={`/verify?next=${encodeURIComponent(nextParam)}`}>
                  Continue to verify ownership
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          ) : (
            <Button
              className="w-full"
              size="lg"
              onClick={() => void handleConnect()}
              loading={busy || status === 'connecting'}
              disabled={installed === false}
            >
              {!busy && status !== 'connecting' ? (
                <Wallet className="size-4" aria-hidden="true" />
              ) : null}
              {busy || status === 'connecting' ? 'Waiting for Freighter…' : 'Connect Freighter'}
            </Button>
          )}

          {status === 'connecting' ? (
            <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Approve the connection request in the Freighter extension.
            </p>
          ) : null}

          <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5 text-xs leading-relaxed text-muted-foreground">
            <p className="font-medium text-foreground">Network must match</p>
            <p className="mt-1">
              After connecting, Freighter&apos;s network passphrase must equal{' '}
              <span className="font-mono text-[0.6875rem] text-foreground">
                {STELLAR_NETWORK.networkPassphrase}
              </span>
              . The app will refuse to authenticate on a different network.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
