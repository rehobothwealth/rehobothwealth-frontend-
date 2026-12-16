'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CircleAlert, ExternalLink, Layers, RefreshCw, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared/copy-button';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LimitationsAlert } from '@/components/shared/limitations-alert';
import { Spinner } from '@/components/shared/loading';
import { PageHeader } from '@/components/shared/page-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { CONTRACTS_CONFIGURED, STELLAR_NETWORK, explorerContractUrl } from '@/config/stellar';
import { useOnChainStrategies } from '@/lib/stellar/hooks';
import { formatBps } from '@/lib/stellar/format';
import {
  ALL_STRATEGY_FILTER,
  collectStrategyCategories,
  filterStrategies,
  hasStrategyFilters,
} from '@/features/strategies/filters';
import { strategiesApi } from '@/lib/api/endpoints';
import { formatDateTime } from '@/lib/formatting/date';
import { STRATEGY_STATUS_LABELS } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import { shortenAddress } from '@/lib/utilities/utils';
import type { StrategyStatus } from '@/types/api';

const ALL_VALUE = ALL_STRATEGY_FILTER;
const STATUSES: StrategyStatus[] = ['DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED'];

function StrategyStatusBadge({ status }: { status: StrategyStatus }) {
  const variant =
    status === 'ACTIVE'
      ? 'success'
      : status === 'PAUSED'
        ? 'warning'
        : status === 'DRAFT'
          ? 'info'
          : 'muted';
  return <Badge variant={variant}>{STRATEGY_STATUS_LABELS[status] ?? status}</Badge>;
}

function BackendCatalogSection() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(ALL_VALUE);
  const [categoryFilter, setCategoryFilter] = useState(ALL_VALUE);

  const strategiesQuery = useQuery({
    queryKey: queryKeys.strategies(),
    queryFn: ({ signal }) => strategiesApi.list({}, signal),
  });

  const strategies = useMemo(() => strategiesQuery.data ?? [], [strategiesQuery.data]);
  const categories = useMemo(() => collectStrategyCategories(strategies), [strategies]);
  const filters = useMemo(
    () => ({ search, status: statusFilter, category: categoryFilter }),
    [search, statusFilter, categoryFilter],
  );
  const filtered = useMemo(() => filterStrategies(strategies, filters), [strategies, filters]);
  const filtersActive = hasStrategyFilters(filters);

  if (strategiesQuery.isPending && !strategiesQuery.data) {
    return (
      <div className="py-10">
        <Spinner label="Loading strategy catalog…" />
      </div>
    );
  }
  if (strategiesQuery.isError && !strategiesQuery.data) {
    return (
      <ErrorState
        title="Could not load the strategy catalog"
        error={strategiesQuery.error}
        onRetry={() => void strategiesQuery.refetch()}
        retrying={strategiesQuery.isFetching}
      />
    );
  }
  if (strategies.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="No backend strategies in the catalog"
        description="The backend global strategy catalog returned no records. Strategy catalog entries are managed by administrators; no performance or allocation metrics are available for them here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            aria-label="Search strategies"
            placeholder="Search name, slug, description, category"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[8.5rem]" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All statuses</SelectItem>
              {STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {STRATEGY_STATUS_LABELS[status] ?? status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[9.5rem]" aria-label="Filter by category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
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
                setStatusFilter(ALL_VALUE);
                setCategoryFilter(ALL_VALUE);
              }}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          compact
          icon={Search}
          title="No strategies match these filters"
          description="Adjust the search or filters to see catalog entries."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch('');
                setStatusFilter(ALL_VALUE);
                setCategoryFilter(ALL_VALUE);
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Showing {filtered.length} of {strategies.length} catalog strateg
            {strategies.length === 1 ? 'y' : 'ies'}
          </p>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filtered.map((strategy) => (
              <Card key={strategy.id} className="flex flex-col">
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base">{strategy.name}</CardTitle>
                      <CardDescription className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[0.6875rem]">{strategy.slug}</span>
                        {strategy.category ? (
                          <Badge variant="outline">{strategy.category}</Badge>
                        ) : null}
                      </CardDescription>
                    </div>
                    <StrategyStatusBadge status={strategy.status} />
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4">
                  <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {strategy.description ?? 'No description is recorded for this catalog entry.'}
                  </p>
                  <p className="text-[0.6875rem] text-muted-foreground">
                    Updated {formatDateTime(strategy.updatedAt)}
                  </p>
                  <div className="mt-auto">
                    <Button asChild variant="outline" className="w-full">
                      <Link href={`/strategies/${strategy.id}`}>
                        View catalog details
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function OnChainStrategiesSection() {
  const strategiesQuery = useOnChainStrategies();

  if (!CONTRACTS_CONFIGURED) {
    return (
      <Alert variant="warning">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>No on-chain deployment configured for {STELLAR_NETWORK.label}</AlertTitle>
          <AlertDescription>
            StrategyRegistry contract IDs are not configured for this network, so on-chain strategy
            metadata is unavailable.
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  if (!STELLAR_NETWORK.contracts.strategyRegistry || !STELLAR_NETWORK.simulationSource) {
    return (
      <Alert variant="warning">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>On-chain strategy reads are not configured</AlertTitle>
          <AlertDescription>
            Reading the StrategyRegistry contract requires a configured contract ID and a funded
            simulation source account (NEXT_PUBLIC_STELLAR_SIMULATION_SOURCE).
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  if (strategiesQuery.isPending && !strategiesQuery.data) {
    return (
      <div className="py-10">
        <Spinner label="Reading strategy registry from Soroban RPC…" />
      </div>
    );
  }
  if (strategiesQuery.isError && !strategiesQuery.data) {
    return (
      <ErrorState
        title="Could not read the on-chain StrategyRegistry"
        error={strategiesQuery.error}
        onRetry={() => void strategiesQuery.refetch()}
        retrying={strategiesQuery.isFetching}
      />
    );
  }
  const strategies = strategiesQuery.data ?? [];
  if (strategies.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="No strategies registered on-chain"
        description="The StrategyRegistry contract returned zero strategy records for this deployment."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Read directly from the StrategyRegistry contract on {STELLAR_NETWORK.label}. Allocation
          caps are limits enforced by vault contracts, not current allocations or performance.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void strategiesQuery.refetch()}
          loading={strategiesQuery.isFetching && !strategiesQuery.isPending}
        >
          {!(strategiesQuery.isFetching && !strategiesQuery.isPending) ? (
            <RefreshCw className="size-3.5" aria-hidden="true" />
          ) : null}
          Refresh
        </Button>
      </div>
      <TableWrapper className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Max allocation</TableHead>
              <TableHead>Adapter</TableHead>
              <TableHead>Asset contract</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {strategies.map((strategy) => (
              <TableRow key={strategy.id}>
                <TableCell className="font-numeric text-xs">#{strategy.id}</TableCell>
                <TableCell className="font-medium">{strategy.name}</TableCell>
                <TableCell>
                  <Badge variant={strategy.active ? 'success' : 'muted'}>
                    {strategy.active ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-numeric">
                  {formatBps(strategy.maxAllocationBps)}
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-1">
                    <span className="font-mono text-[0.6875rem] text-muted-foreground">
                      {shortenAddress(strategy.adapter, 6, 4)}
                    </span>
                    <CopyButton value={strategy.adapter} label="Copy adapter contract address" />
                    <Button variant="ghost" size="iconSm" asChild>
                      <a
                        href={explorerContractUrl(strategy.adapter)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View ${strategy.name} adapter on explorer`}
                      >
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </Button>
                  </span>
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-1">
                    <span className="font-mono text-[0.6875rem] text-muted-foreground">
                      {shortenAddress(strategy.asset, 6, 4)}
                    </span>
                    <CopyButton value={strategy.asset} label="Copy asset contract address" />
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(strategy.createdAt * 1000)}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/strategies/chain-${strategy.id}`}>
                        Details
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableWrapper>
    </div>
  );
}

export default function StrategiesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Strategies"
        title="Strategy catalog and on-chain registry"
        description="Two separate sources: backend catalog entries for bookkeeping and metadata, and StrategyRegistry contract records with real allocation caps and adapters on Soroban."
      />

      <Alert variant="info">
        <Layers aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Backend catalog entries are not on-chain strategies</AlertTitle>
          <AlertDescription>
            The backend stores only names, slugs, descriptions, categories, and statuses — it has no
            allocation, APY, risk score, or performance fields. On-chain strategy metadata comes
            from the StrategyRegistry contract. This app does not compute performance, risk ratings,
            or recommendations from either source; active user positions appear per vault on each
            vault page.
          </AlertDescription>
        </div>
      </Alert>

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">Backend catalog</TabsTrigger>
          <TabsTrigger value="onchain">On-chain StrategyRegistry</TabsTrigger>
        </TabsList>
        <TabsContent value="catalog">
          <div className="space-y-4">
            <BackendCatalogSection />
          </div>
        </TabsContent>
        <TabsContent value="onchain">
          <OnChainStrategiesSection />
        </TabsContent>
      </Tabs>

      <LimitationsAlert
        title="What is not available on this page"
        limitations={[
          'No APY, historical return, Sharpe ratio, or other performance metric exists in either source.',
          'No risk profile or risk scoring is stored on these contract records; vault pages show contract risk limits and pause flags instead.',
          'Strategy registry records do not link directly to backend catalog UUIDs; matching by name on detail pages is informational only.',
          'No automated strategy recommendations are generated by the frontend.',
        ]}
      />
    </div>
  );
}
