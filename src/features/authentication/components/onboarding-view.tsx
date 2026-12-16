'use client';

import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  LayoutDashboard,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AddressChip } from '@/components/shared/address-chip';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { Spinner } from '@/components/shared/loading';
import { NetworkBadge, NetworkNotice } from '@/components/shared/network-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CONTRACTS_CONFIGURED, STELLAR_NETWORK } from '@/config/stellar';
import { useSessionQuery } from '@/features/authentication/use-session';

const NEXT_STEPS = [
  {
    href: '/assets',
    title: 'Review supported assets',
    description: 'Inspect the asset registry entries active on this network.',
  },
  {
    href: '/vaults',
    title: 'Explore vaults',
    description: 'Compare on-chain Soroban vaults and your backend vault records.',
  },
  {
    href: '/security',
    title: 'Understand the security model',
    description: 'See how authorization, signing, and confirmation work.',
  },
];

export function OnboardingView() {
  const router = useRouter();
  const sessionQuery = useSessionQuery();
  const session = sessionQuery.data;

  useEffect(() => {
    if (session && !session.authenticated) {
      router.replace('/connect-wallet');
    }
  }, [session, router]);

  if (sessionQuery.isPending && !session) {
    return <Spinner label="Loading your account…" />;
  }
  if (sessionQuery.isError && !session) {
    return (
      <div className="w-full max-w-md">
        <ErrorState
          title="Could not load your account"
          error={sessionQuery.error}
          onRetry={() => void sessionQuery.refetch()}
        />
      </div>
    );
  }
  if (!session?.authenticated || !session.user) {
    return (
      <div className="flex flex-col items-center gap-4">
        <Spinner label="Redirecting to wallet connection…" />
      </div>
    );
  }

  const { user, wallet } = session;
  const displayName = user.displayName ?? 'Wallet user';

  return (
    <div className="w-full max-w-3xl space-y-5">
      <div>
        <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-primary uppercase">
          Welcome aboard
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-balance">
          You are verified, {displayName}
        </h1>
        <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          Your session is active and stored in a secure httpOnly cookie. Take a moment to review
          where your data comes from before exploring the dashboard.
        </p>
      </div>

      <NetworkNotice />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Wallet className="size-4 text-primary" aria-hidden="true" />
              Wallet &amp; session
            </CardTitle>
            <NetworkBadge />
          </div>
          <CardDescription>
            Signed challenge verified for this account. No secret key was requested or stored.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
              <p className="text-xs text-muted-foreground">Account</p>
              <p className="mt-1 text-sm font-medium">{displayName}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Role: {user.role} · Status: {user.status}
              </p>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
              <p className="text-xs text-muted-foreground">Stellar network</p>
              <p className="mt-1 text-sm font-medium">{STELLAR_NETWORK.label}</p>
              <p className="mt-0.5 font-mono text-[0.6875rem] text-muted-foreground">
                {STELLAR_NETWORK.networkPassphrase}
              </p>
            </div>
          </div>
          {wallet ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-background px-3.5 py-3">
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-muted-foreground">Verified wallet</p>
                <AddressChip address={wallet.address} chars={[8, 6]} />
              </div>
              <Badge variant={wallet.verified ? 'success' : 'warning'}>
                {wallet.verified ? (
                  <CheckCircle2 aria-hidden="true" />
                ) : (
                  <CircleAlert aria-hidden="true" />
                )}
                {wallet.verified ? 'Ownership verified' : 'Verification pending'}
              </Badge>
            </div>
          ) : (
            <EmptyState
              compact
              icon={Wallet}
              title="No wallet linked to this account yet"
              description="Connect the wallet associated with your account in Settings to manage it."
            />
          )}
          {wallet && !wallet.verified ? (
            <Alert variant="warning">
              <CircleAlert aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Wallet ownership still needs verification</AlertTitle>
                <AlertDescription>
                  Complete the ownership challenge in{' '}
                  <Link
                    href="/settings"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Settings
                  </Link>{' '}
                  before relying on this wallet for recorded transactions.
                </AlertDescription>
              </div>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        {NEXT_STEPS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-primary/30"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{item.title}</p>
              <ArrowRight
                className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between sm:pt-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {CONTRACTS_CONFIGURED
                ? `On-chain vault views target the configured ${STELLAR_NETWORK.label} deployment. All financial actions still require your explicit signature.`
                : 'No on-chain contract deployment is configured for this network yet. Vault actions will remain unavailable until contract IDs are configured.'}
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link href="/dashboard">
              <LayoutDashboard className="size-4" aria-hidden="true" />
              Go to dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
