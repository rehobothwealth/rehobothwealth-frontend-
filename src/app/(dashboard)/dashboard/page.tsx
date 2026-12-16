'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Bot,
  CircleDollarSign,
  Clock3,
  ExternalLink,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Vault as VaultIcon,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ConfirmedNetUnitsTable } from '@/features/analytics/components/confirmed-net-units-table';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LimitationsAlert } from '@/components/shared/limitations-alert';
import { PageLoading, Spinner } from '@/components/shared/loading';
import { MetricCard } from '@/components/shared/metric-card';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table';
import { CONTRACTS_CONFIGURED, STELLAR_NETWORK } from '@/config/stellar';
import { useOnChainUserPositions } from '@/lib/stellar/hooks';
import { formatTokenUnits } from '@/lib/stellar/format';
import { useWalletConnection } from '@/features/wallet/use-wallet-connection';
import { analyticsApi, notificationsApi, transactionsApi } from '@/lib/api/endpoints';
import { formatAmount } from '@/lib/formatting/amount';
import { formatDateTime, formatRelativeTime } from '@/lib/formatting/date';
import { transactionTypeLabel } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import { shortenAddress } from '@/lib/utilities/utils';
import { useAuth } from '@/features/authentication/auth-gate';

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const { readAddress } = useWalletConnection();
  const [refreshing, setRefreshing] = useState(false);

  const overviewQuery = useQuery({
    queryKey: queryKeys.analyticsOverview,
    queryFn: ({ signal }) => analyticsApi.overview(signal),
  });
  const transactionsQuery = useQuery({
    queryKey: queryKeys.transactions,
    queryFn: ({ signal }) => transactionsApi.list(signal),
  });
  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: ({ signal }) => notificationsApi.list(signal),
  });
  const positionsQuery = useOnChainUserPositions(readAddress);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.analyticsOverview }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transactions }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: ['stellar', 'onchain'] }),
      ]);
    } finally {
      setRefreshing(false);
    }
  }

  if (overviewQuery.isPending && !overviewQuery.data) {
    return <PageLoading label="Loading your dashboard…" />;
  }
  if (overviewQuery.isError && !overviewQuery.data) {
    return (
      <ErrorState
        title="Could not load dashboard analytics"
        error={overviewQuery.error}
        onRetry={() => void overviewQuery.refetch()}
        retrying={overviewQuery.isFetching}
      />
    );
  }
  if (!overviewQuery.data) {
    return null;
  }

  const overview = overviewQuery.data;
  const { lifecycle } = overview;
  const inFlightCount =
    (lifecycle.deposits.byStatus.PENDING ?? 0) +
    (lifecycle.withdrawals.byStatus.PENDING ?? 0) +
    (lifecycle.withdrawals.byStatus.AUTHORIZED ?? 0) +
    (lifecycle.transactions.byStatus.PENDING ?? 0) +
    (lifecycle.transactions.byStatus.AUTHORIZED ?? 0) +
    (lifecycle.transactions.byStatus.SUBMITTED ?? 0);
  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter((item) => item.status === 'SENT').length;
  const recentTransactions = (transactionsQuery.data ?? []).slice(0, 5);
  const positions = (positionsQuery.data ?? []).filter(
    (position) => position.shares > 0n || position.position > 0n,
  );
  const walletLabel = session.wallet?.address ?? readAddress ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Portfolio command center"
        description="Confirmed records from the RehobothWealth backend alongside live reads from the deployed Soroban contracts. No market prices are invented here."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleRefresh()}
            loading={refreshing}
          >
            {!refreshing ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
            Refresh
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Confirmed asset balances"
          value={overview.confirmedNetUnits.length}
          hint="Assets with reconciled backend deposit and withdrawal records."
          icon={CircleDollarSign}
        />
        <MetricCard
          label="Recorded transactions"
          value={lifecycle.transactions.total}
          hint="All transaction intents in the backend ledger, including open and cancelled records."
          icon={Layers}
        />
        <MetricCard
          label="In-flight actions"
          value={inFlightCount}
          hint="Deposits, withdrawals, or transactions not yet confirmed or closed."
          icon={Clock3}
        />
        <MetricCard
          label="Unread notifications"
          value={notificationsQuery.isError ? '—' : unreadCount}
          hint="In-app notifications with status SENT waiting to be read."
          icon={ShieldCheck}
        />
      </div>

      <Alert variant="warning">
        <CircleDollarSign aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Fiat valuations and performance charts are unavailable</AlertTitle>
          <AlertDescription>
            No market-price, FX, or historical time-series feed is configured. RehobothWealth
            reports native token units from confirmed records and on-chain contract reads instead of
            estimating a dollar value, APY, or return.
          </AlertDescription>
        </div>
      </Alert>

      <LimitationsAlert limitations={overview.limitations} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>Confirmed balances by asset</CardTitle>
                  <CardDescription>
                    Reconciled deposits minus reconciled withdrawals. Values are exact token units.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/analytics">
                    Open analytics
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <ConfirmedNetUnitsTable rows={overview.confirmedNetUnits} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <VaultIcon className="size-4 text-primary" aria-hidden="true" />
                    On-chain vault positions
                  </CardTitle>
                  <CardDescription>
                    Share balances read directly from the deployed Soroban vault contracts on{' '}
                    {STELLAR_NETWORK.label}.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/vaults">
                    Discover vaults
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {!CONTRACTS_CONFIGURED ? (
                <Alert variant="warning">
                  <AlertTitle>On-chain contracts are not configured</AlertTitle>
                  <AlertDescription>
                    No verified contract deployment is configured for {STELLAR_NETWORK.label}, so
                    vault positions cannot be read.
                  </AlertDescription>
                </Alert>
              ) : !walletLabel ? (
                <EmptyState
                  compact
                  icon={Wallet}
                  title="No wallet address available"
                  description="Connect and verify a wallet to read its on-chain vault positions."
                  action={
                    <Button asChild size="sm">
                      <Link href="/connect-wallet">Connect wallet</Link>
                    </Button>
                  }
                />
              ) : positionsQuery.isPending ? (
                <div className="py-6">
                  <Spinner label="Reading on-chain positions…" />
                </div>
              ) : positionsQuery.isError ? (
                <ErrorState
                  title="Could not read on-chain positions"
                  error={positionsQuery.error}
                  onRetry={() => void positionsQuery.refetch()}
                  retrying={positionsQuery.isFetching}
                />
              ) : positions.length === 0 ? (
                <EmptyState
                  compact
                  icon={VaultIcon}
                  title="No on-chain vault shares found"
                  description={`No share balance was found for ${shortenAddress(walletLabel, 6, 4)} in the vaults registered in the VaultFactory.`}
                  action={
                    <Button asChild size="sm" variant="outline">
                      <Link href="/vaults">Browse vaults</Link>
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Reading positions for{' '}
                    <span className="font-mono text-foreground">
                      {shortenAddress(walletLabel, 6, 4)}
                    </span>
                    . On-chain positions are separate from the backend confirmed balances above.
                  </p>
                  <TableWrapper>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Vault</TableHead>
                          <TableHead className="text-right">Shares</TableHead>
                          <TableHead className="text-right">Estimated asset value</TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {positions.map((position) => (
                          <TableRow key={position.record.vault}>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-medium">{position.record.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {position.assetSymbol ?? 'Asset'} ·{' '}
                                  {position.record.active ? 'Active' : 'Inactive'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-numeric">
                              {formatTokenUnits(position.shares, position.shareDecimals)}
                              {position.record.symbol ? (
                                <span className="ml-1 text-xs text-muted-foreground">
                                  {position.record.symbol}
                                </span>
                              ) : null}
                            </TableCell>
                            <TableCell className="text-right font-numeric">
                              {formatTokenUnits(position.position, position.assetDecimals, {
                                symbol: position.assetSymbol ?? undefined,
                              })}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" asChild>
                                <Link href={`/vaults/${position.record.vault}`}>
                                  Open
                                  <ExternalLink className="size-3.5" aria-hidden="true" />
                                </Link>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableWrapper>
                  <p className="text-[0.6875rem] leading-relaxed text-muted-foreground">
                    Estimated asset value is read from the vault&apos;s pro-rata position view and
                    is not a fiat valuation. On-chain vault actions are not written into the backend
                    classic transaction ledger.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>Recent transactions</CardTitle>
                  <CardDescription>
                    Latest five backend transaction records across all lifecycle states.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/transactions">
                    View all
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {transactionsQuery.isPending && !transactionsQuery.data ? (
                <div className="py-6">
                  <Spinner label="Loading transactions…" />
                </div>
              ) : transactionsQuery.isError ? (
                <ErrorState
                  title="Could not load recent transactions"
                  error={transactionsQuery.error}
                  onRetry={() => void transactionsQuery.refetch()}
                  retrying={transactionsQuery.isFetching}
                />
              ) : recentTransactions.length === 0 ? (
                <EmptyState
                  compact
                  title="No transactions recorded yet"
                  description="Create a transaction intent from the Transactions page to begin the authorize, sign, submit, and confirm flow."
                  action={
                    <Button asChild size="sm">
                      <Link href="/transactions">Create transaction</Link>
                    </Button>
                  }
                />
              ) : (
                <TableWrapper>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Asset</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentTransactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell>{transactionTypeLabel(transaction.type)}</TableCell>
                          <TableCell>{transaction.assetSymbol}</TableCell>
                          <TableCell className="text-right font-numeric">
                            {formatAmount(transaction.amount, { maxFractionDigits: 7 })}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={transaction.status} />
                          </TableCell>
                          <TableCell>
                            <span title={formatDateTime(transaction.createdAt)}>
                              {formatRelativeTime(transaction.createdAt)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableWrapper>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
              <CardDescription>Common next steps for your account.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              <Button asChild variant="outline" className="justify-between">
                <Link href="/transactions">
                  <span className="flex items-center gap-2">
                    <Sparkles className="size-4 text-primary" aria-hidden="true" />
                    New transaction
                  </span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-between">
                <Link href="/vaults">
                  <span className="flex items-center gap-2">
                    <VaultIcon className="size-4 text-primary" aria-hidden="true" />
                    Explore vaults
                  </span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-between">
                <Link href="/ai-assistant">
                  <span className="flex items-center gap-2">
                    <Bot className="size-4 text-primary" aria-hidden="true" />
                    Ask the assistant
                  </span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Notifications</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/notifications">Open</Link>
                </Button>
              </div>
              <CardDescription>
                {notificationsQuery.isError
                  ? 'Notifications could not be loaded.'
                  : `${unreadCount} unread of ${notifications.length} total.`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {notificationsQuery.isError ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void notificationsQuery.refetch()}
                >
                  Retry notifications
                </Button>
              ) : notifications.slice(0, 3).length === 0 ? (
                <p className="text-xs text-muted-foreground">No notifications yet.</p>
              ) : (
                notifications.slice(0, 3).map((notification) => (
                  <div
                    key={notification.id}
                    className="space-y-0.5 border-b border-border/60 pb-2 last:border-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-foreground">{notification.title}</p>
                      {notification.status === 'SENT' ? (
                        <span
                          className="mt-1 size-1.5 shrink-0 rounded-full bg-primary"
                          aria-label="Unread"
                        />
                      ) : null}
                    </div>
                    <p className="line-clamp-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
                      {notification.body}
                    </p>
                    <p className="text-[0.625rem] text-muted-foreground/80">
                      {formatRelativeTime(notification.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data provenance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">Backend records:</span> balances and
                transaction statuses come from authenticated RehobothWealth API responses. Only
                confirmed records are counted as balances.
              </p>
              <p>
                <span className="font-medium text-foreground">On-chain reads:</span> vault data is
                read from the Soroban RPC endpoint for {STELLAR_NETWORK.label} using the configured
                deployment record.
              </p>
              <p>
                <span className="font-medium text-foreground">Not integrated:</span> prices, FX
                rates, APY, fee fiat values, and historical performance series.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
