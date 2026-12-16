'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CircleAlert,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Waypoints,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { Spinner } from '@/components/shared/loading';
import { MetricCard } from '@/components/shared/metric-card';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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
import { ClassicRequestsSection } from '@/features/transactions/components/classic-requests-section';
import { TransactionDetailsDialog } from '@/features/transactions/components/transaction-details-dialog';
import { TransactionFormDialog } from '@/features/transactions/components/transaction-form-dialog';
import { assetsApi, transactionsApi, walletsApi } from '@/lib/api/endpoints';
import { formatDateTime, formatRelativeTime } from '@/lib/formatting/date';
import { transactionTypeLabel } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import { STELLAR_TX_HASH_REGEX } from '@/lib/validation/schemas';
import type { TransactionRecord, TransactionStatus, TransactionType } from '@/types/api';

const ALL_VALUE = 'all';

const TX_TYPES: TransactionType[] = [
  'DEPOSIT',
  'WITHDRAWAL',
  'TRANSFER',
  'TRADE',
  'YIELD_CLAIM',
  'FEE',
  'OTHER',
];

const TX_STATUSES: TransactionStatus[] = [
  'PENDING',
  'AUTHORIZED',
  'SUBMITTED',
  'CONFIRMED',
  'FAILED',
  'CANCELLED',
];

export default function TransactionsPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<TransactionRecord | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(ALL_VALUE);
  const [statusFilter, setStatusFilter] = useState(ALL_VALUE);

  const transactionsQuery = useQuery({
    queryKey: queryKeys.transactions,
    queryFn: ({ signal }) => transactionsApi.list(signal),
  });
  const assetsQuery = useQuery({
    queryKey: queryKeys.assets(),
    queryFn: ({ signal }) => assetsApi.list({}, signal),
  });
  const walletsQuery = useQuery({
    queryKey: queryKeys.wallets,
    queryFn: () => walletsApi.list(),
  });

  const transactions = useMemo(() => transactionsQuery.data ?? [], [transactionsQuery.data]);

  const activeSelected = useMemo(() => {
    if (!selected) {
      return null;
    }
    return transactions.find((item) => item.id === selected.id) ?? selected;
  }, [selected, transactions]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions.filter((transaction) => {
      if (typeFilter !== ALL_VALUE && transaction.type !== typeFilter) {
        return false;
      }
      if (statusFilter !== ALL_VALUE && transaction.status !== statusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const haystack = [
        transaction.id,
        transaction.assetSymbol,
        transaction.memo ?? '',
        transaction.stellarTxHash ?? '',
        transaction.sourceAccount ?? '',
        transaction.destinationAccount ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [transactions, search, typeFilter, statusFilter]);

  const counts = useMemo(() => {
    const byStatus = new Map<string, number>();
    for (const transaction of transactions) {
      byStatus.set(transaction.status, (byStatus.get(transaction.status) ?? 0) + 1);
    }
    return {
      total: transactions.length,
      pending: byStatus.get('PENDING') ?? 0,
      authorized: byStatus.get('AUTHORIZED') ?? 0,
      submitted: byStatus.get('SUBMITTED') ?? 0,
      confirmed: byStatus.get('CONFIRMED') ?? 0,
    };
  }, [transactions]);

  function refresh() {
    void transactionsQuery.refetch();
    void assetsQuery.refetch();
    void walletsQuery.refetch();
  }

  const filtersActive =
    search.trim() !== '' || typeFilter !== ALL_VALUE || statusFilter !== ALL_VALUE;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Transactions"
        title="Classic transaction ledger"
        description="Create backend transaction intents, authorize them through the deterministic risk engine, sign classic Stellar transfers with Freighter, and reconcile submitted hashes against Horizon."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={refresh}
              loading={transactionsQuery.isFetching && !transactionsQuery.isPending}
            >
              {!(transactionsQuery.isFetching && !transactionsQuery.isPending) ? (
                <RefreshCw className="size-3.5" aria-hidden="true" />
              ) : null}
              Refresh
            </Button>
            <Button size="sm" onClick={() => setFormOpen(true)}>
              <Plus className="size-4" aria-hidden="true" />
              New transaction
            </Button>
          </>
        }
      />

      <Alert variant="info">
        <Waypoints aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>How the classic transaction pipeline works</AlertTitle>
          <AlertDescription>
            <span className="font-medium text-foreground">PENDING</span> intents are bookkeeping
            only. Authorization runs the backend risk engine and does not move funds.
            <span className="font-medium text-foreground"> AUTHORIZED</span> TRANSFER intents can be
            built and signed locally in Freighter, then the resulting hash is attached and
            reconciled against Stellar Horizon ({STELLAR_NETWORK.label}). The backend never signs
            transactions for you, and Soroban vault actions on the{' '}
            <Link
              href="/vaults"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Vaults
            </Link>{' '}
            page are not written to this ledger.
          </AlertDescription>
        </div>
      </Alert>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total intents"
          value={counts.total}
          hint="All backend transaction records for your account"
        />
        <MetricCard
          label="Awaiting authorization"
          value={counts.pending}
          hint="PENDING intents that have not been evaluated yet"
        />
        <MetricCard
          label="Authorized"
          value={counts.authorized}
          hint="Allowed by risk policy; ready for Stellar signing"
        />
        <MetricCard
          label="Submitted / confirmed"
          value={`${counts.submitted} / ${counts.confirmed}`}
          badge={<StatusBadge status="SUBMITTED" />}
          hint="Awaiting Horizon reconciliation / verified on-chain"
        />
      </div>

      <Tabs defaultValue="intents">
        <TabsList>
          <TabsTrigger value="intents">Transaction intents</TabsTrigger>
          <TabsTrigger value="requests">Deposit & withdrawal requests</TabsTrigger>
        </TabsList>

        <TabsContent value="intents">
          <div className="space-y-4">
            <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-3 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  aria-label="Search transactions"
                  placeholder="Search hash, asset, memo, or address"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[9.5rem]" aria-label="Filter by transaction type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>All types</SelectItem>
                    {TX_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {transactionTypeLabel(type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[9.5rem]" aria-label="Filter by transaction status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>All statuses</SelectItem>
                    {TX_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {filtersActive ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSearch('');
                      setTypeFilter(ALL_VALUE);
                      setStatusFilter(ALL_VALUE);
                    }}
                  >
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </div>

            {transactionsQuery.isPending && !transactionsQuery.data ? (
              <div className="py-10">
                <Spinner label="Loading transactions…" />
              </div>
            ) : transactionsQuery.isError && !transactionsQuery.data ? (
              <ErrorState
                title="Could not load transactions"
                error={transactionsQuery.error}
                onRetry={() => void transactionsQuery.refetch()}
                retrying={transactionsQuery.isFetching}
              />
            ) : transactions.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No transaction intents yet"
                description="Create a PENDING intent to record a planned deposit, withdrawal, transfer, or other action. Nothing moves until you authorize it and submit a signed Stellar transaction hash."
                action={
                  <Button size="sm" onClick={() => setFormOpen(true)}>
                    <Plus className="size-4" aria-hidden="true" />
                    New transaction
                  </Button>
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                compact
                icon={Search}
                title="No transactions match these filters"
                description="Adjust the search text or filters to see more records."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearch('');
                      setTypeFilter(ALL_VALUE);
                      setStatusFilter(ALL_VALUE);
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <>
                <p className="text-xs text-muted-foreground">
                  Showing {filtered.length} of {transactions.length} transaction
                  {transactions.length === 1 ? '' : 's'}
                </p>
                <TableWrapper className="bg-card">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Source / destination</TableHead>
                        <TableHead>Stellar hash</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {transactionTypeLabel(transaction.type)}
                              </span>
                              {transaction.memo ? (
                                <span className="line-clamp-1 text-xs text-muted-foreground">
                                  {transaction.memo}
                                </span>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-numeric">
                            {transaction.amount} {transaction.assetSymbol}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge status={transaction.status} />
                              {transaction.riskDecision?.decision === 'DENY' &&
                              transaction.status === 'PENDING' ? (
                                <span className="inline-flex items-center gap-1 text-[0.625rem] text-destructive">
                                  <CircleAlert className="size-3" aria-hidden="true" />
                                  Risk denied
                                </span>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex max-w-[13rem] flex-col gap-0.5 font-mono text-[0.625rem] text-muted-foreground">
                              <span className="truncate">{transaction.sourceAccount ?? '—'}</span>
                              <span className="truncate">
                                {transaction.destinationAccount ?? '—'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {transaction.stellarTxHash ? (
                              STELLAR_TX_HASH_REGEX.test(transaction.stellarTxHash) ? (
                                <a
                                  href={explorerTxUrl(transaction.stellarTxHash)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-mono text-[0.6875rem] text-primary underline-offset-4 hover:underline"
                                >
                                  {transaction.stellarTxHash.slice(0, 10)}…
                                  <ExternalLink className="size-3" aria-hidden="true" />
                                </a>
                              ) : (
                                <span className="font-mono text-[0.6875rem]">
                                  {transaction.stellarTxHash.slice(0, 10)}…
                                </span>
                              )
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span
                              className="text-xs text-muted-foreground"
                              title={formatDateTime(transaction.createdAt)}
                            >
                              {formatRelativeTime(transaction.createdAt)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelected(transaction)}
                              >
                                Manage
                                <ArrowRight className="size-3.5" aria-hidden="true" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableWrapper>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="requests">
          <ClassicRequestsSection />
        </TabsContent>
      </Tabs>

      <TransactionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        assets={assetsQuery.data ?? []}
        wallets={walletsQuery.data ?? []}
        onCreated={(created) => setSelected(created)}
      />
      <TransactionDetailsDialog
        open={Boolean(activeSelected)}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
          }
        }}
        transaction={activeSelected}
        assets={assetsQuery.data ?? []}
        wallets={walletsQuery.data ?? []}
      />
    </div>
  );
}
