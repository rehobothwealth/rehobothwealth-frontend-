'use client';

import { useQuery } from '@tanstack/react-query';
import { Activity, BarChart3, CircleAlert, Download, Info, RefreshCw, Wallet } from 'lucide-react';
import { useMemo } from 'react';
import { ConfirmedActivityChart } from '@/components/charts/confirmed-activity-chart';
import { NetUnitCompositionChart } from '@/components/charts/net-unit-composition-chart';
import { ConfirmedNetUnitsTable } from '@/features/analytics/components/confirmed-net-units-table';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LimitationsAlert } from '@/components/shared/limitations-alert';
import { Spinner } from '@/components/shared/loading';
import { MetricCard } from '@/components/shared/metric-card';
import { NetworkNotice } from '@/components/shared/network-badge';
import { PageHeader } from '@/components/shared/page-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { STELLAR_NETWORK } from '@/config/stellar';
import { analyticsApi } from '@/lib/api/endpoints';
import { buildCsv, downloadCsv, type CsvColumn } from '@/lib/export/csv';
import { formatDateTime } from '@/lib/formatting/date';
import { transactionTypeLabel } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import type { AnalyticsOverview, ConfirmedNetUnits, LifecycleCounts } from '@/types/api';

function lifecycleStatusEntries(counts: LifecycleCounts): Array<[string, number]> {
  return Object.entries(counts.byStatus).sort((a, b) => b[1] - a[1]);
}

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

interface LifecycleRow {
  rail: string;
  state: string;
  count: number;
}

const lifecycleColumns: CsvColumn<LifecycleRow>[] = [
  { header: 'Rail', value: (row) => row.rail },
  { header: 'State', value: (row) => row.state },
  { header: 'Count', value: (row) => row.count },
];

const netUnitColumns: CsvColumn<ConfirmedNetUnits>[] = [
  { header: 'Asset ID', value: (row) => row.assetId ?? '' },
  { header: 'Symbol', value: (row) => row.symbol },
  { header: 'Name', value: (row) => row.name },
  { header: 'Type', value: (row) => row.assetType ?? '' },
  { header: 'Network', value: (row) => row.network ?? '' },
  { header: 'Decimals', value: (row) => row.decimals ?? '' },
  { header: 'Confirmed deposits', value: (row) => row.confirmedDeposits },
  { header: 'Confirmed withdrawals', value: (row) => row.confirmedWithdrawals },
  { header: 'Net units', value: (row) => row.netUnits },
];

function LifecycleTable({
  title,
  counts,
  itemLabel,
}: {
  title: string;
  counts: LifecycleCounts;
  itemLabel: string;
}) {
  const entries = lifecycleStatusEntries(counts);
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <span className="font-numeric text-xs text-muted-foreground">
          {counts.total} total {itemLabel}
          {counts.total === 1 ? '' : 's'}
        </span>
      </div>
      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No {itemLabel} records in the backend yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {entries.map(([status, count]) => (
            <div
              key={status}
              className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/40 px-2.5 py-1.5"
            >
              <Badge variant="outline" className="font-mono text-[0.625rem]">
                {status}
              </Badge>
              <span className="font-numeric text-sm font-semibold">{count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function exportLifecycleCsv(overview: AnalyticsOverview): void {
  const rows: LifecycleRow[] = [];
  for (const [state, count] of lifecycleStatusEntries(overview.lifecycle.deposits)) {
    rows.push({ rail: 'deposits', state, count });
  }
  if (lifecycleStatusEntries(overview.lifecycle.deposits).length === 0) {
    rows.push({ rail: 'deposits', state: 'ALL', count: overview.lifecycle.deposits.total });
  }
  for (const [state, count] of lifecycleStatusEntries(overview.lifecycle.withdrawals)) {
    rows.push({ rail: 'withdrawals', state, count });
  }
  if (lifecycleStatusEntries(overview.lifecycle.withdrawals).length === 0) {
    rows.push({ rail: 'withdrawals', state: 'ALL', count: overview.lifecycle.withdrawals.total });
  }
  const tx = overview.lifecycle.transactions;
  for (const [state, count] of Object.entries(tx.byStatus)) {
    rows.push({ rail: 'transaction_intents_status', state, count });
  }
  for (const [type, count] of Object.entries(tx.byType)) {
    rows.push({ rail: 'transaction_intents_type', state: type, count });
  }
  downloadCsv(
    `rehobothwealth-lifecycle-${new Date().toISOString().slice(0, 10)}.csv`,
    buildCsv(rows, lifecycleColumns),
  );
}

function exportNetUnitsCsv(rows: ConfirmedNetUnits[]): void {
  downloadCsv(
    `rehobothwealth-confirmed-net-units-${new Date().toISOString().slice(0, 10)}.csv`,
    buildCsv(rows, netUnitColumns),
  );
}

export default function AnalyticsPage() {
  const overviewQuery = useQuery({
    queryKey: queryKeys.analyticsOverview,
    queryFn: ({ signal }) => analyticsApi.overview(signal),
  });

  const overview = overviewQuery.data;

  const barData = useMemo(() => {
    if (!overview) {
      return [];
    }
    return overview.confirmedNetUnits.map((row) => ({
      symbol: row.symbol,
      deposits: toNumber(row.confirmedDeposits),
      withdrawals: toNumber(row.confirmedWithdrawals),
      decimals: row.decimals ?? 7,
    }));
  }, [overview]);

  const allocationData = useMemo(() => {
    if (!overview) {
      return [];
    }
    return overview.confirmedNetUnits
      .map((row) => ({
        symbol: row.symbol,
        netUnits: Math.max(0, toNumber(row.netUnits)),
        netUnitsRaw: row.netUnits,
        decimals: row.decimals ?? 7,
      }))
      .filter((row) => row.netUnits > 0);
  }, [overview]);

  const hasBarData = barData.some((row) => row.deposits > 0 || row.withdrawals > 0);
  const totalPositiveNetUnits = allocationData.reduce((sum, row) => sum + row.netUnits, 0);

  const isLoading = overviewQuery.isPending && !overview;
  const isError = overviewQuery.isError && !overview;
  const isRefreshing = overviewQuery.isFetching && !overviewQuery.isPending;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Analytics"
        title="Confirmed activity and lifecycle analytics"
        description="Lifecycle counts and confirmed net token units derived from your backend records. No fiat valuation, prices, yield, or historical performance series are computed here."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void overviewQuery.refetch()}
            loading={isRefreshing}
          >
            {!isRefreshing ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
            Refresh
          </Button>
        }
      />

      <NetworkNotice />

      {isLoading ? (
        <div className="py-10">
          <Spinner label="Loading analytics overview…" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load analytics"
          error={overviewQuery.error}
          onRetry={() => void overviewQuery.refetch()}
          retrying={overviewQuery.isFetching}
        />
      ) : !overview ? null : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Confirmed net unit balances"
              value={String(overview.confirmedNetUnits.length)}
              hint="Assets with confirmed deposit/withdrawal records"
              icon={Wallet}
            />
            <MetricCard
              label="Deposit requests"
              value={String(overview.lifecycle.deposits.total)}
              hint={`${overview.lifecycle.deposits.byStatus.CONFIRMED ?? 0} confirmed`}
              icon={Activity}
            />
            <MetricCard
              label="Withdrawal requests"
              value={String(overview.lifecycle.withdrawals.total)}
              hint={`${overview.lifecycle.withdrawals.byStatus.CONFIRMED ?? 0} confirmed`}
              icon={BarChart3}
            />
            <MetricCard
              label="Transaction intents"
              value={String(overview.lifecycle.transactions.total)}
              hint={`${overview.lifecycle.transactions.byStatus.CONFIRMED ?? 0} confirmed`}
              icon={Activity}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Info className="size-3.5" aria-hidden="true" />
            Generated {formatDateTime(overview.generatedAt)} · Scope:{' '}
            <Badge variant="outline" className="font-mono text-[0.625rem]">
              {overview.scope}
            </Badge>
          </div>

          <Alert variant="warning">
            <CircleAlert aria-hidden="true" />
            <div className="space-y-1">
              <AlertTitle>What these analytics do and do not include</AlertTitle>
              <AlertDescription>
                <ul className="list-disc space-y-1 pl-4">
                  <li>
                    Confirmed net units are token unit counts from reconciled backend records. Units
                    of different assets are not additive and are never converted to a fiat value.
                  </li>
                  <li>
                    Direct Soroban vault actions (deposits, withdrawals, reward claims performed in
                    the vault page) are not backend ledger records and are excluded from these
                    totals; live vault balances appear on each vault page.
                  </li>
                  <li>
                    There is no historical time series, APY, realized yield, fee total, or reward
                    income in this response because the backend stores no price or fee data.
                  </li>
                </ul>
              </AlertDescription>
            </div>
          </Alert>

          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>Lifecycle counts</CardTitle>
                <CardDescription>
                  Request states recorded by the backend for this user. Counts include pending,
                  authorized, submitted, confirmed, failed, and cancelled records exactly as stored.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportLifecycleCsv(overview)}
                disabled={
                  overview.lifecycle.deposits.total === 0 &&
                  overview.lifecycle.withdrawals.total === 0
                }
              >
                <Download className="size-3.5" aria-hidden="true" />
                Export lifecycle CSV
              </Button>
            </CardHeader>
            <CardContent className="grid gap-6 lg:grid-cols-3">
              <LifecycleTable
                title="Deposits"
                counts={overview.lifecycle.deposits}
                itemLabel="deposit request"
              />
              <LifecycleTable
                title="Withdrawals"
                counts={overview.lifecycle.withdrawals}
                itemLabel="withdrawal request"
              />
              <div className="space-y-4">
                <div>
                  <h3 className="mb-2 text-sm font-medium">Transaction intents by status</h3>
                  {Object.keys(overview.lifecycle.transactions.byStatus).length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No transaction intents recorded.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(overview.lifecycle.transactions.byStatus).map(
                        ([status, count]) => (
                          <div
                            key={status}
                            className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/40 px-2.5 py-1.5"
                          >
                            <Badge variant="outline" className="font-mono text-[0.625rem]">
                              {status}
                            </Badge>
                            <span className="font-numeric text-sm font-semibold">{count}</span>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-medium">Transaction intents by type</h3>
                  {Object.keys(overview.lifecycle.transactions.byType).length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No transaction intents recorded.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(overview.lifecycle.transactions.byType).map(
                        ([type, count]) => (
                          <div
                            key={type}
                            className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/40 px-2.5 py-1.5"
                          >
                            <span className="text-xs text-muted-foreground">
                              {transactionTypeLabel(type)}
                            </span>
                            <span className="font-numeric text-sm font-semibold">{count}</span>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>Confirmed net units</CardTitle>
                <CardDescription>
                  Per-asset totals from reconciled deposits and withdrawals. Unit counts only — no
                  price conversion is applied.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {allocationData.length > 0 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportNetUnitsCsv(overview.confirmedNetUnits)}
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    Export CSV
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              <ConfirmedNetUnitsTable rows={overview.confirmedNetUnits} />
            </CardContent>
          </Card>

          <div className="grid gap-4 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardHeader>
                <CardTitle>Confirmed deposits vs withdrawals</CardTitle>
                <CardDescription>
                  Token units confirmed per asset. Different assets are shown side by side as raw
                  units and must not be summed together.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!hasBarData ? (
                  <EmptyState
                    compact
                    icon={BarChart3}
                    title="No confirmed activity to chart"
                    description="Charts appear once deposit or withdrawal records are reconciled as CONFIRMED."
                  />
                ) : (
                  <ConfirmedActivityChart data={barData} />
                )}
              </CardContent>
            </Card>

            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Net unit composition</CardTitle>
                <CardDescription>
                  Share of positive confirmed net token units by asset. This is a unit-count
                  composition, not a portfolio allocation by value.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {allocationData.length === 0 ? (
                  <EmptyState
                    compact
                    icon={BarChart3}
                    title="No positive confirmed net units"
                    description="A composition chart appears when at least one asset has a positive confirmed net unit balance."
                  />
                ) : (
                  <>
                    <NetUnitCompositionChart
                      data={allocationData}
                      totalPositiveNetUnits={totalPositiveNetUnits}
                    />
                    <p className="mt-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
                      Percentages compare raw token units across assets and ignore decimals and
                      market price. They are not a valuation or investment allocation.
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {overview.limitations.length > 0 ? (
            <Alert variant="info">
              <Info aria-hidden="true" />
              <div className="space-y-1">
                <AlertTitle>Backend-reported limitations</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc space-y-1 pl-4">
                    {overview.limitations.map((limitation) => (
                      <li key={limitation}>{limitation}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </div>
            </Alert>
          ) : null}

          <LimitationsAlert
            title="Analytics unavailable in the current backend"
            limitations={[
              'No fiat portfolio valuation, asset prices, or exchange rates are available; net units are never converted to currency.',
              'No historical performance series, time-weighted returns, APY, or realized-vs-estimated yield exists in the backend.',
              'No fee, gas, or reward-income analytics are recorded for backend deposit, withdrawal, or transaction-intent records.',
              'On-chain Soroban vault positions and reward claims are read directly from contracts and are not part of this backend overview.',
              `Active Stellar network: ${STELLAR_NETWORK.label}. Confirmed unit records show their own recorded network per asset.`,
            ]}
          />
        </>
      )}
    </div>
  );
}
