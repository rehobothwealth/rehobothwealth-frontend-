'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  ExternalLink,
  Layers,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CopyButton } from '@/components/shared/copy-button';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LimitationsAlert } from '@/components/shared/limitations-alert';
import { Spinner } from '@/components/shared/loading';
import { MetricCard } from '@/components/shared/metric-card';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
import { CONTRACTS_CONFIGURED, STELLAR_NETWORK, explorerContractUrl } from '@/config/stellar';
import { useOnChainAssetInfo, useOnChainStrategies } from '@/lib/stellar/hooks';
import { formatBps } from '@/lib/stellar/format';
import { strategiesApi, vaultRecordsApi } from '@/lib/api/endpoints';
import { formatDateTime } from '@/lib/formatting/date';
import { STRATEGY_STATUS_LABELS } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import { shortenAddress } from '@/lib/utilities/utils';
import { STELLAR_CONTRACT_ID_REGEX, UUID_REGEX } from '@/lib/validation/schemas';

function BackButton() {
  return (
    <Button variant="ghost" size="sm" asChild className="-ml-2">
      <Link href="/strategies">
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to strategies
      </Link>
    </Button>
  );
}

function BackendStrategyDetail({ strategyId }: { strategyId: string }) {
  const strategyQuery = useQuery({
    queryKey: queryKeys.strategy(strategyId),
    queryFn: () => strategiesApi.get(strategyId),
  });
  const vaultRecordsQuery = useQuery({
    queryKey: queryKeys.vaultRecords,
    queryFn: ({ signal }) => vaultRecordsApi.list(signal),
  });
  const onChainStrategiesQuery = useOnChainStrategies();

  if (strategyQuery.isPending && !strategyQuery.data) {
    return (
      <div className="space-y-4">
        <BackButton />
        <div className="py-10">
          <Spinner label="Loading strategy…" />
        </div>
      </div>
    );
  }
  if (strategyQuery.isError && !strategyQuery.data) {
    return (
      <div className="space-y-4">
        <BackButton />
        <ErrorState
          title="Could not load this strategy"
          error={strategyQuery.error}
          onRetry={() => void strategyQuery.refetch()}
          retrying={strategyQuery.isFetching}
        />
      </div>
    );
  }
  const strategy = strategyQuery.data;
  if (!strategy) {
    return null;
  }

  const linkedVaults = (vaultRecordsQuery.data ?? []).filter(
    (record) => record.strategyId === strategy.id,
  );
  const normalizedName = strategy.name.trim().toLowerCase();
  const onChainMatches = (onChainStrategiesQuery.data ?? []).filter(
    (candidate) => candidate.name.trim().toLowerCase() === normalizedName,
  );

  return (
    <div className="space-y-5">
      <BackButton />

      <PageHeader
        eyebrow="Backend strategy catalog entry"
        title={strategy.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono text-[0.6875rem]">
              {strategy.slug}
            </Badge>
            <StatusBadge status={strategy.status} />
            {strategy.category ? <Badge variant="outline">{strategy.category}</Badge> : null}
          </span>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void strategyQuery.refetch();
              void vaultRecordsQuery.refetch();
            }}
            loading={strategyQuery.isFetching && !strategyQuery.isPending}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      <Alert variant="info">
        <Layers aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Backend catalog metadata only</AlertTitle>
          <AlertDescription>
            This entry stores a name, slug, description, category, and status. It has no allocation,
            performance, APY, risk rating, or asset fields, and it is not a Soroban contract record.
          </AlertDescription>
        </div>
      </Alert>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Catalog metadata</CardTitle>
            <CardDescription>Values stored by the RehobothWealth backend.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border/60 text-sm">
              <div className="flex items-start justify-between gap-4 py-3 first:pt-0">
                <dt className="text-muted-foreground">Strategy ID</dt>
                <dd className="font-mono text-xs break-all">{strategy.id}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Slug</dt>
                <dd className="font-mono text-xs">{strategy.slug}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Category</dt>
                <dd className="text-right font-medium">{strategy.category ?? 'Uncategorized'}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Status</dt>
                <dd>{STRATEGY_STATUS_LABELS[strategy.status] ?? strategy.status}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Created</dt>
                <dd className="text-right text-xs">{formatDateTime(strategy.createdAt)}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3 last:pb-0">
                <dt className="text-muted-foreground">Last updated</dt>
                <dd className="text-right text-xs">{formatDateTime(strategy.updatedAt)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Description</CardTitle>
            <CardDescription>Written description from the backend catalog record.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {strategy.description || 'No description is recorded for this catalog entry.'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Linked backend vault records</CardTitle>
          <CardDescription>
            Off-chain bookkeeping records that reference this catalog strategy by ID. These are not
            on-chain vaults or positions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {vaultRecordsQuery.isPending && !vaultRecordsQuery.data ? (
            <Spinner label="Loading linked vault records…" />
          ) : vaultRecordsQuery.isError ? (
            <Alert variant="warning">
              <CircleAlert aria-hidden="true" />
              <AlertTitle>Vault records unavailable</AlertTitle>
              <AlertDescription>
                Your backend vault records could not be loaded, so linked records cannot be shown.
              </AlertDescription>
            </Alert>
          ) : linkedVaults.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No backend vault records link to this strategy. Create or edit a vault record in the
              Backend vault records tab on the Vaults page to link one.
            </p>
          ) : (
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Record name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {linkedVaults.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium">{record.name}</TableCell>
                      <TableCell>
                        <StatusBadge status={record.status} />
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(record.updatedAt)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Button variant="outline" size="sm" asChild>
                            <Link href="/vaults">
                              Vaults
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
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>On-chain StrategyRegistry context</CardTitle>
          <CardDescription>
            Contract records with the same name on {STELLAR_NETWORK.label}. Name matching is
            informational only; backend catalog entries do not store an on-chain strategy ID.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!CONTRACTS_CONFIGURED || !STELLAR_NETWORK.contracts.strategyRegistry ? (
            <p className="text-xs text-muted-foreground">
              On-chain StrategyRegistry reads are not configured for this network.
            </p>
          ) : onChainStrategiesQuery.isPending ? (
            <Spinner label="Reading StrategyRegistry…" />
          ) : onChainStrategiesQuery.isError ? (
            <Alert variant="warning">
              <CircleAlert aria-hidden="true" />
              <TitleAndDescription
                title="Could not read the on-chain StrategyRegistry"
                description="The contract query failed. Use Refresh to try again."
              />
            </Alert>
          ) : onChainMatches.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No on-chain strategy in the StrategyRegistry has the name “{strategy.name}”. The
              backend catalog entry may describe a strategy that is not registered on this
              deployment.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {onChainMatches.map((match) => (
                <div
                  key={match.id}
                  className="space-y-2 rounded-lg border border-border/70 bg-muted/25 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      #{match.id} · {match.name}
                    </p>
                    <Badge variant={match.active ? 'success' : 'muted'}>
                      {match.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Max allocation {formatBps(match.maxAllocationBps)} · adapter{' '}
                    <span className="font-mono">{shortenAddress(match.adapter, 6, 4)}</span>
                  </p>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/strategies/chain-${match.id}`}>
                      View on-chain strategy
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <LimitationsAlert
        title="What this catalog entry does not provide"
        limitations={[
          'No performance history, APY, PnL, or realized/estimated yield is stored for catalog entries.',
          'No risk profile, risk score, asset allocation, or liquidity data is stored.',
          'No user positions or recommendations are stored for this strategy.',
          'Backend catalog entries are read-only for non-admin users; management happens through admin-only backend endpoints.',
        ]}
      />
    </div>
  );
}

function TitleAndDescription({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-1">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </div>
  );
}

function OnChainStrategyDetail({ chainId }: { chainId: number }) {
  const strategiesQuery = useOnChainStrategies();
  const strategy = (strategiesQuery.data ?? []).find((item) => item.id === chainId) ?? null;
  const assetAddress =
    strategy && STELLAR_CONTRACT_ID_REGEX.test(strategy.asset) ? strategy.asset : null;
  const assetQuery = useOnChainAssetInfo(assetAddress);

  if (!CONTRACTS_CONFIGURED) {
    return (
      <div className="space-y-4">
        <BackButton />
        <Alert variant="warning">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>No on-chain deployment configured for {STELLAR_NETWORK.label}</AlertTitle>
            <AlertDescription>
              StrategyRegistry contract IDs are not configured for this network.
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (!STELLAR_NETWORK.contracts.strategyRegistry || !STELLAR_NETWORK.simulationSource) {
    return (
      <div className="space-y-4">
        <BackButton />
        <Alert variant="warning">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>On-chain strategy reads are not configured</AlertTitle>
            <AlertDescription>
              A configured StrategyRegistry contract ID and simulation source account are required.
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (strategiesQuery.isPending && !strategiesQuery.data) {
    return (
      <div className="space-y-4">
        <BackButton />
        <div className="py-10">
          <Spinner label="Reading StrategyRegistry from Soroban RPC…" />
        </div>
      </div>
    );
  }
  if (strategiesQuery.isError && !strategiesQuery.data) {
    return (
      <div className="space-y-4">
        <BackButton />
        <ErrorState
          title="Could not read the on-chain StrategyRegistry"
          error={strategiesQuery.error}
          onRetry={() => void strategiesQuery.refetch()}
          retrying={strategiesQuery.isFetching}
        />
      </div>
    );
  }
  if (!strategy) {
    return (
      <div className="space-y-4">
        <BackButton />
        <EmptyState
          icon={Layers}
          title={`Strategy #${chainId} was not found in the StrategyRegistry`}
          description="The registry contract did not return a strategy with this numeric ID. Open a strategy from the On-chain StrategyRegistry tab to see valid IDs."
        />
      </div>
    );
  }

  const registryContract = STELLAR_NETWORK.contracts.strategyRegistry;

  return (
    <div className="space-y-5">
      <BackButton />

      <PageHeader
        eyebrow="On-chain strategy"
        title={strategy.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-numeric">
              Strategy #{strategy.id}
            </Badge>
            <Badge variant={strategy.active ? 'success' : 'muted'}>
              {strategy.active ? 'Active' : 'Inactive'}
            </Badge>
            {STELLAR_NETWORK.isTestNetwork ? <Badge variant="warning">Testnet</Badge> : null}
            <span>Registered in StrategyRegistry on {STELLAR_NETWORK.label}</span>
          </span>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void strategiesQuery.refetch();
              void assetQuery.refetch();
            }}
            loading={strategiesQuery.isFetching && !strategiesQuery.isPending}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Strategy ID"
          icon={Layers}
          value={`#${strategy.id}`}
          hint="Numeric identifier in the StrategyRegistry contract"
        />
        <MetricCard
          label="Max allocation"
          icon={ShieldCheck}
          value={formatBps(strategy.maxAllocationBps)}
          hint="Allocation cap enforced by vault contracts, not current allocation"
        />
        <MetricCard
          label="Registry status"
          icon={ShieldCheck}
          value={strategy.active ? 'Active' : 'Inactive'}
          hint="Whether the registry marks this strategy as active"
        />
        <MetricCard
          label="Registered"
          icon={Layers}
          value={formatDateTime(strategy.createdAt * 1000)}
          hint="Creation timestamp recorded by the contract"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Contract identifiers</CardTitle>
            <CardDescription>
              Addresses recorded by the StrategyRegistry contract. They are copied from contract
              state, not invented by the frontend.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
              <p className="text-xs font-medium text-muted-foreground">Strategy adapter contract</p>
              <div className="mt-1.5 flex items-start justify-between gap-2">
                <p className="font-mono text-xs break-all">{strategy.adapter}</p>
                <div className="flex shrink-0 items-center gap-1">
                  <CopyButton value={strategy.adapter} label="Copy adapter address" />
                  <Button variant="ghost" size="iconSm" asChild>
                    <a
                      href={explorerContractUrl(strategy.adapter)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View adapter contract on explorer"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
              <p className="text-xs font-medium text-muted-foreground">Asset contract</p>
              <div className="mt-1.5 flex items-start justify-between gap-2">
                <p className="font-mono text-xs break-all">{strategy.asset}</p>
                <div className="flex shrink-0 items-center gap-1">
                  <CopyButton value={strategy.asset} label="Copy asset address" />
                  <Button variant="ghost" size="iconSm" asChild>
                    <a
                      href={explorerContractUrl(strategy.asset)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View asset contract on explorer"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
              <p className="text-xs font-medium text-muted-foreground">StrategyRegistry contract</p>
              <div className="mt-1.5 flex items-start justify-between gap-2">
                <p className="font-mono text-xs break-all">{registryContract}</p>
                <div className="flex shrink-0 items-center gap-1">
                  <CopyButton value={registryContract} label="Copy registry address" />
                  <Button variant="ghost" size="iconSm" asChild>
                    <a
                      href={explorerContractUrl(registryContract)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View StrategyRegistry contract on explorer"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Asset registry check</CardTitle>
            <CardDescription>
              Looks up the strategy&apos;s asset contract in the on-chain AssetRegistry.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!assetAddress ? (
              <p className="text-xs text-muted-foreground">
                The strategy&apos;s asset value is not a valid contract address, so it cannot be
                looked up in the AssetRegistry.
              </p>
            ) : assetQuery.isPending ? (
              <Spinner label="Reading AssetRegistry…" />
            ) : assetQuery.isError ? (
              <Alert variant="warning">
                <CircleAlert aria-hidden="true" />
                <TitleAndDescription
                  title="Could not read AssetRegistry"
                  description="The asset metadata query failed. The raw asset contract address is shown on the left."
                />
              </Alert>
            ) : assetQuery.data ? (
              <>
                <Badge variant={assetQuery.data.enabled ? 'success' : 'warning'}>
                  {assetQuery.data.enabled
                    ? 'Asset enabled in AssetRegistry'
                    : 'Asset disabled in AssetRegistry'}
                </Badge>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                    <dt className="text-muted-foreground">On-chain symbol</dt>
                    <dd className="mt-1 font-mono font-medium">{assetQuery.data.symbol || '—'}</dd>
                  </div>
                  <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                    <dt className="text-muted-foreground">On-chain decimals</dt>
                    <dd className="mt-1 font-numeric font-medium">{assetQuery.data.decimals}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <Alert variant="info">
                <CircleAlert aria-hidden="true" />
                <div className="space-y-1">
                  <AlertTitle>Asset not found in AssetRegistry</AlertTitle>
                  <AlertDescription>
                    The AssetRegistry contract returned no entry for this asset contract address.
                    The strategy&apos;s asset may not be enabled for vault operations on-chain.
                  </AlertDescription>
                </div>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>

      <Alert variant="info">
        <Layers aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Positions and performance are not shown here</AlertTitle>
          <AlertDescription>
            This page shows StrategyRegistry metadata only. Actual deployed balances per strategy
            are read from each vault contract on that vault&apos;s page (see the Vaults page). No
            performance history, APY, risk score, or recommendation exists for this strategy in the
            frontend data sources.
          </AlertDescription>
        </div>
      </Alert>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href="/vaults">
            View vaults and strategy positions
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/strategies">All strategies</Link>
        </Button>
      </div>

      <LimitationsAlert
        title="What this on-chain strategy record includes"
        limitations={[
          'Only registry metadata is stored: name, adapter address, asset address, max allocation cap, active flag, and creation timestamp.',
          'The max allocation percentage is an upper limit enforced by vaults, not the strategy’s current allocation or balance.',
          'No performance, realized or estimated yield, risk rating, or recommendation is computed.',
          'No direct link to backend catalog strategies exists; name matching on catalog pages is informational.',
          ...(STELLAR_NETWORK.isTestNetwork
            ? [
                `This deployment is on ${STELLAR_NETWORK.label}; testnet contracts carry no real-world value.`,
              ]
            : []),
        ]}
      />
    </div>
  );
}

export default function StrategyDetailPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === 'string' ? params.id : '';

  if (UUID_REGEX.test(id)) {
    return <BackendStrategyDetail strategyId={id} />;
  }
  const chainMatch = /^chain-(\d+)$/.exec(id);
  if (chainMatch?.[1]) {
    return <OnChainStrategyDetail chainId={Number.parseInt(chainMatch[1], 10)} />;
  }

  return (
    <div className="space-y-4">
      <BackButton />
      <Alert variant="warning">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Unrecognized strategy identifier</AlertTitle>
          <AlertDescription>
            Use a strategy from the catalog or on-chain registry list. Backend strategies use UUIDs;
            on-chain strategies use identifiers like chain-1.
          </AlertDescription>
        </div>
      </Alert>
    </div>
  );
}
