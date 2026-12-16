'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CircleAlert,
  Clock,
  ExternalLink,
  Globe2,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Network,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sun,
  User as UserIcon,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmActionDialog } from '@/components/shared/confirm-action-dialog';
import { CopyButton } from '@/components/shared/copy-button';
import { ErrorState } from '@/components/shared/error-state';
import { LimitationsAlert } from '@/components/shared/limitations-alert';
import { Spinner } from '@/components/shared/loading';
import { NetworkBadge, NetworkNotice } from '@/components/shared/network-badge';
import { PageHeader } from '@/components/shared/page-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CONTRACTS_CONFIGURED,
  STELLAR_NETWORK,
  explorerAccountUrl,
  explorerContractUrl,
} from '@/config/stellar';
import { useAuth } from '@/features/authentication/auth-gate';
import { UNAUTHENTICATED_SESSION } from '@/features/authentication/use-session';
import { WalletsSettings } from '@/features/wallet/components/wallets-settings';
import { disconnectFreighterWallet } from '@/features/wallet/wallet-service';
import { authApi, usersApi } from '@/lib/api/endpoints';
import { formatDateTime } from '@/lib/formatting/date';
import { queryKeys } from '@/lib/query/keys';
import { useMounted } from '@/hooks/use-mounted';
import { getErrorMessage, shortenAddress } from '@/lib/utilities/utils';

const CONTRACT_LABELS: Array<{ key: keyof typeof STELLAR_NETWORK.contracts; label: string }> = [
  { key: 'accessManager', label: 'Access Manager' },
  { key: 'assetRegistry', label: 'Asset Registry' },
  { key: 'feeManager', label: 'Fee Manager' },
  { key: 'emergencyManager', label: 'Emergency Manager' },
  { key: 'riskManager', label: 'Risk Manager' },
  { key: 'strategyRegistry', label: 'Strategy Registry' },
  { key: 'strategyExecutor', label: 'Strategy Executor' },
  { key: 'yieldDistributor', label: 'Yield Distributor' },
  { key: 'treasuryManager', label: 'Treasury Manager' },
  { key: 'vaultFactory', label: 'Vault Factory' },
];

function ProfileSection() {
  const { session } = useAuth();
  const userQuery = useQuery({
    queryKey: queryKeys.user,
    queryFn: () => usersApi.me(),
  });
  const user = userQuery.data ?? session.user;

  return (
    <div className="space-y-4">
      <Alert variant="info">
        <Info aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Profile fields are read-only here</AlertTitle>
          <AlertDescription>
            The backend exposes no endpoint to update profile details, email, or display name after
            registration, so this page does not offer editing controls. Your account is
            wallet-authenticated; no password or email verification is used.
          </AlertDescription>
        </div>
      </Alert>

      {userQuery.isPending && !session.user ? (
        <div className="py-6">
          <Spinner label="Loading profile…" />
        </div>
      ) : userQuery.isError && !user ? (
        <ErrorState
          title="Could not load your profile"
          error={userQuery.error}
          onRetry={() => void userQuery.refetch()}
          retrying={userQuery.isFetching}
        />
      ) : user ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserIcon className="size-4 text-primary" aria-hidden="true" />
                  Account profile
                </CardTitle>
                <CardDescription>Identity returned by GET /users/me.</CardDescription>
              </div>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label="Refresh profile"
                onClick={() => void userQuery.refetch()}
                loading={userQuery.isFetching}
              >
                {!userQuery.isFetching ? (
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                ) : null}
              </Button>
            </CardHeader>
            <CardContent className="space-y-0">
              <dl className="divide-y divide-border/60 text-sm">
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Display name</dt>
                  <dd className="text-right font-medium">
                    {user.displayName ?? <span className="text-muted-foreground">Not set</span>}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">User ID</dt>
                  <dd className="flex items-center gap-1 font-mono text-xs">
                    <span className="break-all">{user.id}</span>
                    <CopyButton value={user.id} label="Copy user ID" />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="text-right text-xs">
                    {user.email ?? (
                      <span className="text-muted-foreground">
                        None recorded (wallet authentication)
                      </span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Role</dt>
                  <dd>
                    <Badge variant={user.role === 'ADMIN' ? 'warning' : 'outline'}>
                      {user.role}
                    </Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">Account status</dt>
                  <dd>
                    <Badge
                      variant={
                        user.status === 'ACTIVE'
                          ? 'success'
                          : user.status === 'SUSPENDED'
                            ? 'destructive'
                            : 'warning'
                      }
                    >
                      {user.status}
                    </Badge>
                  </dd>
                </div>
                {user.createdAt ? (
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-muted-foreground">Member since</dt>
                    <dd className="font-numeric text-xs">{formatDateTime(user.createdAt)}</dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <WalletIcon className="size-4 text-primary" aria-hidden="true" />
                Session wallet
              </CardTitle>
              <CardDescription>
                The wallet whose signature verified your current backend session.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {session.wallet ? (
                <>
                  <dl className="divide-y divide-border/60 text-sm">
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-muted-foreground">Label</dt>
                      <dd className="font-medium">{session.wallet.label ?? 'Unlabeled'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-muted-foreground">Address</dt>
                      <dd
                        className="flex items-center gap-1 font-mono text-xs"
                        title={session.wallet.address}
                      >
                        <span>{shortenAddress(session.wallet.address, 8, 6)}</span>
                        <CopyButton
                          value={session.wallet.address}
                          label="Copy session wallet address"
                        />
                        <a
                          href={explorerAccountUrl(session.wallet.address)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                          aria-label="View session wallet on explorer"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="text-muted-foreground">Ownership</dt>
                      <dd>
                        {session.wallet.verified ? (
                          <Badge variant="success">Verified</Badge>
                        ) : (
                          <Badge variant="warning">Unverified</Badge>
                        )}
                      </dd>
                    </div>
                    {session.wallet.verifiedAt ? (
                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <dt className="text-muted-foreground">Verified at</dt>
                        <dd className="font-numeric text-xs">
                          {formatDateTime(session.wallet.verifiedAt)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    This wallet is used as the read address for on-chain vault positions. Manage
                    additional verified wallets in the Wallets tab.
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No wallet is attached to this session.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

function NetworkSection() {
  return (
    <div className="space-y-4">
      <NetworkNotice />
      {!CONTRACTS_CONFIGURED ? (
        <Alert variant="warning">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>No complete on-chain deployment configured</AlertTitle>
            <AlertDescription>
              Vault Factory or Asset Registry contract IDs are not configured for{' '}
              {STELLAR_NETWORK.label}. On-chain reads and writes that depend on them are disabled
              until the environment configuration supplies valid contract IDs.
            </AlertDescription>
          </div>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe2 className="size-4 text-primary" aria-hidden="true" />
              Active Stellar network
            </CardTitle>
            <CardDescription>
              Determined at startup from NEXT_PUBLIC_STELLAR_NETWORK and related environment
              variables.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border/60 text-sm">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted-foreground">Network</dt>
                <dd>
                  <NetworkBadge />
                </dd>
              </div>
              <div className="space-y-1 py-2.5">
                <dt className="text-muted-foreground">Network passphrase</dt>
                <dd className="font-mono text-[0.6875rem] break-all text-foreground">
                  {STELLAR_NETWORK.networkPassphrase}
                </dd>
              </div>
              <div className="space-y-1 py-2.5">
                <dt className="text-muted-foreground">Horizon URL</dt>
                <dd className="font-mono text-[0.6875rem] break-all text-foreground">
                  {STELLAR_NETWORK.horizonUrl}
                </dd>
              </div>
              <div className="space-y-1 py-2.5">
                <dt className="text-muted-foreground">Soroban RPC URL</dt>
                <dd className="font-mono text-[0.6875rem] break-all text-foreground">
                  {STELLAR_NETWORK.rpcUrl}
                </dd>
              </div>
              <div className="space-y-1 py-2.5">
                <dt className="text-muted-foreground">Simulation source account</dt>
                <dd className="flex flex-wrap items-center gap-1.5 font-mono text-[0.6875rem] break-all text-foreground">
                  {STELLAR_NETWORK.simulationSource ?? 'Not configured'}
                  {STELLAR_NETWORK.simulationSource ? (
                    <>
                      <CopyButton
                        value={STELLAR_NETWORK.simulationSource}
                        label="Copy simulation source address"
                      />
                      <a
                        href={explorerAccountUrl(STELLAR_NETWORK.simulationSource)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label="View simulation source account on explorer"
                      >
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    </>
                  ) : null}
                </dd>
              </div>
              <div className="space-y-1 py-2.5">
                <dt className="text-muted-foreground">Deployment record</dt>
                <dd className="text-xs text-foreground">
                  {STELLAR_NETWORK.deploymentSource ? (
                    <span className="font-mono break-all">{STELLAR_NETWORK.deploymentSource}</span>
                  ) : (
                    'No verified deployment record configured'
                  )}
                  {STELLAR_NETWORK.deployedAt ? (
                    <span className="block text-muted-foreground">
                      Deployed {formatDateTime(STELLAR_NETWORK.deployedAt)} ·{' '}
                      {STELLAR_NETWORK.verifiedDeployment ? 'verified deployment' : 'unverified'}
                    </span>
                  ) : null}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Network className="size-4 text-primary" aria-hidden="true" />
              Network behavior
            </CardTitle>
            <CardDescription>
              How RehobothWealth handles network selection and wallet alignment.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <p className="flex items-start gap-2">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="font-medium text-foreground">No in-app network switching.</span>{' '}
                The active network is fixed by environment configuration for the deployment. Change
                NEXT_PUBLIC_STELLAR_NETWORK and restart the app to target another network.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <WalletIcon className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="font-medium text-foreground">Freighter must match.</span> Signing
                and wallet authentication are blocked unless Freighter is connected to{' '}
                {STELLAR_NETWORK.label}. If the wallet reports another network, switch it in
                Freighter and reconnect.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <Info className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="font-medium text-foreground">Classic payments vs Soroban.</span>{' '}
                Classic Stellar payments use Horizon on the active network. Vault actions use the
                Soroban RPC endpoint and the contract IDs listed below.
              </span>
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link href="/connect-wallet">Wallet connection status</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contract IDs for {STELLAR_NETWORK.label}</CardTitle>
          <CardDescription>
            Contract addresses from the verified deployment record or environment overrides. Only
            these contracts are called by the app.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {CONTRACT_LABELS.map(({ key, label }) => {
            const contractId = STELLAR_NETWORK.contracts[key];
            return (
              <div
                key={key}
                className="flex flex-col gap-1.5 rounded-lg border border-border/70 bg-background/40 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-sm font-medium">{label}</span>
                {contractId ? (
                  <span className="flex flex-wrap items-center gap-1.5 font-mono text-[0.6875rem] text-muted-foreground">
                    <span className="break-all">{contractId}</span>
                    <CopyButton value={contractId} label={`Copy ${label} contract ID`} />
                    <a
                      href={explorerContractUrl(contractId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                      aria-label={`View ${label} contract on explorer`}
                    >
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </span>
                ) : (
                  <Badge variant="muted">Not configured</Badge>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  const options = [
    {
      value: 'light',
      label: 'Light',
      description: 'Bright surfaces with deep charcoal text and emerald accents.',
      icon: Sun,
    },
    {
      value: 'dark',
      label: 'Dark',
      description: 'Deep navy charcoal foundation with refined emerald accents.',
      icon: Moon,
    },
    {
      value: 'system',
      label: 'System',
      description: 'Follow your operating system appearance automatically.',
      icon: Monitor,
    },
  ] as const;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="size-4 text-primary" aria-hidden="true" />
            Theme
          </CardTitle>
          <CardDescription>
            Choose how RehobothWealth looks on this device. The preference is stored locally in your
            browser by the theme provider.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="Theme preference">
            {options.map((option) => {
              const Icon = option.icon;
              const active = mounted && theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(option.value)}
                  className={
                    active
                      ? 'flex flex-col items-start gap-2 rounded-xl border border-primary/60 bg-primary/8 p-4 text-left ring-2 ring-primary/25 transition-colors'
                      : 'flex flex-col items-start gap-2 rounded-xl border border-border/70 bg-background/40 p-4 text-left transition-colors hover:border-border hover:bg-accent/40'
                  }
                >
                  <span
                    className={
                      active
                        ? 'flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary'
                        : 'flex size-9 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground'
                    }
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium">
                    {option.label}
                    {active ? <span className="sr-only"> (selected)</span> : null}
                  </span>
                  <span className="text-xs leading-relaxed text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              );
            })}
          </div>
          {!mounted ? (
            <p className="mt-3 text-xs text-muted-foreground">Loading saved theme preference…</p>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">
              Current stored preference:{' '}
              <span className="font-medium text-foreground">{theme ?? 'system'}</span>
            </p>
          )}
        </CardContent>
      </Card>

      <LimitationsAlert
        title="Appearance options not available"
        limitations={[
          'No additional accent palettes, density modes, or custom branding settings exist.',
          'Theme choice is stored only in this browser and is not synchronized with your backend account.',
        ]}
      />
    </div>
  );
}

function NotificationsSection() {
  return (
    <div className="space-y-4">
      <Alert variant="info">
        <Bell aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Notification preferences are not implemented in the backend</AlertTitle>
          <AlertDescription>
            The backend stores and delivers notification records, and exposes an inbox plus a
            mark-as-read action. It does not expose endpoints for channel selection, email or push
            settings, subscription topics, quiet hours, or unsubscribing. This page therefore does
            not present preference toggles that could not be saved.
          </AlertDescription>
        </div>
      </Alert>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="size-4 text-primary" aria-hidden="true" />
              What is available
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <p>
              Open the notification inbox to review backend notification records, filter by status
              or type, and mark delivered notifications as read.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/notifications">
                Open notification inbox
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="size-4 text-primary" aria-hidden="true" />
              Notification states
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">Queued (PENDING)</span> — created but
              not delivered yet; cannot be marked read.
            </p>
            <p>
              <span className="font-medium text-foreground">Unread (SENT)</span> — delivered and
              eligible to be marked read.
            </p>
            <p>
              <span className="font-medium text-foreground">Read (READ)</span> — delivered and
              acknowledged.
            </p>
            <p>
              <span className="font-medium text-foreground">Delivery failed (FAILED)</span> — the
              backend could not deliver the notification.
            </p>
          </CardContent>
        </Card>
      </div>

      <LimitationsAlert
        title="Notification features not available"
        limitations={[
          'No notification channel or preference API exists in the backend.',
          'No bulk mark-read, delete, or notification creation endpoints exist for users.',
        ]}
      />
    </div>
  );
}

function SecuritySection() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authApi.logout();
    } catch (error) {
      toast.error(
        getErrorMessage(error, 'The server logout request failed; clearing local session.'),
      );
    } finally {
      disconnectFreighterWallet();
      queryClient.clear();
      queryClient.setQueryData(queryKeys.session, UNAUTHENTICATED_SESSION);
      router.replace('/');
      setSigningOut(false);
      setConfirmOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              Security model
            </CardTitle>
            <CardDescription>How this frontend handles access and signing.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <p className="flex items-start gap-2">
              <KeyRound className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="font-medium text-foreground">Signature-based sessions.</span>{' '}
                Sign-in requires a one-time backend challenge signed by your wallet. Wallet
                addresses are never trusted without signature verification.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="font-medium text-foreground">No secret material.</span> The app
                never asks for your secret key or recovery phrase and never stores private keys in
                local storage, session storage, cookies, or environment variables.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="font-medium text-foreground">
                  Wallet-signed transactions only.
                </span>{' '}
                Every transfer, deposit, withdrawal, vault action, and reward claim is previewed and
                then signed inside Freighter. The frontend cannot sign for you, and validation in
                the browser never replaces backend or smart-contract validation.
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserIcon className="size-4 text-primary" aria-hidden="true" />
              Current session
            </CardTitle>
            <CardDescription>
              Session cookie is httpOnly and managed by the Next.js BFF; it is never readable from
              page scripts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <dl className="divide-y divide-border/60 text-sm">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted-foreground">Account</dt>
                <dd className="text-right text-xs font-medium">
                  {session.user?.displayName ?? 'Wallet account'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted-foreground">Session wallet</dt>
                <dd className="font-mono text-xs">
                  {session.wallet ? shortenAddress(session.wallet.address, 8, 6) : 'None'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted-foreground">On-chain read address</dt>
                <dd className="font-mono text-xs">
                  {session.wallet ? 'Session wallet' : 'Not set'}
                </dd>
              </div>
            </dl>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={signingOut}
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>

      <LimitationsAlert
        title="Account and security features not available"
        limitations={[
          'No active-session list, per-device revocation, or MFA settings exist in the backend; signing out ends the current browser session only.',
          'No account deletion, data export request, or profile editing endpoint is exposed.',
          'No independent security audit has been performed for this frontend or its deployment; see the Security page for details.',
        ]}
      />

      <ConfirmActionDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Sign out of RehobothWealth?"
        description="This clears the session cookie, disconnects Freighter from this app, clears cached account data from memory, and returns you to the landing page."
        confirmLabel="Sign out"
        destructive
        loading={signingOut}
        onConfirm={handleSignOut}
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Settings"
        title="Account, wallets, network, and preferences"
        description="Review your wallet-authenticated profile, manage registered wallets and ownership verification, inspect the active Stellar network and contract deployment, and control appearance and session security."
      />

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="wallets">Wallets</TabsTrigger>
          <TabsTrigger value="network">Network</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <ProfileSection />
        </TabsContent>
        <TabsContent value="wallets">
          <WalletsSettings />
        </TabsContent>
        <TabsContent value="network">
          <NetworkSection />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsSection />
        </TabsContent>
        <TabsContent value="appearance">
          <AppearanceSection />
        </TabsContent>
        <TabsContent value="security">
          <SecuritySection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
