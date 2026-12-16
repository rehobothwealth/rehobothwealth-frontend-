'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Coins,
  ExternalLink,
  LineChart,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CopyButton } from '@/components/shared/copy-button';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { Spinner } from '@/components/shared/loading';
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
import {
  CONTRACTS_CONFIGURED,
  STELLAR_NETWORK,
  explorerAccountUrl,
  explorerContractUrl,
} from '@/config/stellar';
import { useOnChainAssetInfo } from '@/lib/stellar/hooks';
import { assetsApi, transactionsApi } from '@/lib/api/endpoints';
import { formatAmount } from '@/lib/formatting/amount';
import { formatDateTime, formatRelativeTime } from '@/lib/formatting/date';
import { ASSET_TYPE_LABELS, networkLabel, transactionTypeLabel } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import { STELLAR_ADDRESS_REGEX, STELLAR_CONTRACT_ID_REGEX } from '@/lib/validation/schemas';

export default function AssetDetailPage() {
  const params = useParams<{ id: string }>();
  const assetId = typeof params.id === 'string' ? params.id : '';

  const assetQuery = useQuery({
    queryKey: queryKeys.asset(assetId),
    queryFn: () => assetsApi.get(assetId),
    enabled: Boolean(assetId),
  });

  const asset = assetQuery.data;

  const transactionsQuery = useQuery({
    queryKey: queryKeys.transactions,
    queryFn: ({ signal }) => transactionsApi.list(signal),
    enabled: Boolean(asset),
  });

  const onChainAssetAddress =
    asset?.contractAddress && STELLAR_CONTRACT_ID_REGEX.test(asset.contractAddress)
      ? asset.contractAddress
      : null;
  const onChainAssetQuery = useOnChainAssetInfo(onChainAssetAddress);

  if (assetQuery.isPending && !assetQuery.data) {
    return (
      <div className="py-10">
        <Spinner label="Loading asset details…" />
      </div>
    );
  }
  if (assetQuery.isError && !assetQuery.data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/assets">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to assets
          </Link>
        </Button>
        <ErrorState
          title="Could not load this asset"
          error={assetQuery.error}
          onRetry={() => void assetQuery.refetch()}
          retrying={assetQuery.isFetching}
        />
      </div>
    );
  }
  if (!asset) {
    return null;
  }

  const relatedTransactions = (transactionsQuery.data ?? []).filter(
    (transaction) => transaction.assetSymbol.toUpperCase() === asset.symbol.toUpperCase(),
  );
  const issuerExplorer =
    asset.issuer && STELLAR_ADDRESS_REGEX.test(asset.issuer)
      ? explorerAccountUrl(asset.issuer)
      : null;
  const contractExplorer = onChainAssetAddress ? explorerContractUrl(onChainAssetAddress) : null;

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/assets">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to asset registry
        </Link>
      </Button>

      <PageHeader
        eyebrow="Asset details"
        title={`${asset.symbol} · ${asset.name}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{ASSET_TYPE_LABELS[asset.assetType]}</Badge>
            <Badge variant={asset.isActive ? 'success' : 'muted'}>
              {asset.isActive ? 'Registry active' : 'Registry inactive'}
            </Badge>
            <span>{networkLabel(asset.network)}</span>
          </span>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void assetQuery.refetch();
              void onChainAssetQuery.refetch();
            }}
            loading={assetQuery.isFetching && !assetQuery.isPending}
          >
            Refresh
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Registry metadata</CardTitle>
            <CardDescription>
              Asset configuration stored by the RehobothWealth backend.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border/60 text-sm">
              <div className="flex items-start justify-between gap-4 py-3 first:pt-0">
                <dt className="text-muted-foreground">Symbol</dt>
                <dd className="font-mono font-medium">{asset.symbol}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Name</dt>
                <dd className="text-right font-medium">{asset.name}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Asset type</dt>
                <dd className="text-right font-medium">{ASSET_TYPE_LABELS[asset.assetType]}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Network</dt>
                <dd className="text-right font-medium">{networkLabel(asset.network)}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Decimals</dt>
                <dd className="font-numeric text-right font-medium">{asset.decimals}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <Badge variant={asset.isActive ? 'success' : 'muted'}>
                    {asset.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Created</dt>
                <dd className="text-right text-xs">{formatDateTime(asset.createdAt)}</dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3 last:pb-0">
                <dt className="text-muted-foreground">Last updated</dt>
                <dd className="text-right text-xs">{formatDateTime(asset.updatedAt)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Identifiers</CardTitle>
              <CardDescription>
                Public issuer or contract identifiers for the asset on {STELLAR_NETWORK.label}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
                <p className="text-xs font-medium text-muted-foreground">Stellar issuer</p>
                {asset.issuer ? (
                  <div className="mt-1.5 flex items-start justify-between gap-2">
                    <p className="font-mono text-xs break-all text-foreground">{asset.issuer}</p>
                    <div className="flex shrink-0 items-center gap-1">
                      <CopyButton value={asset.issuer} label="Copy issuer address" />
                      {issuerExplorer ? (
                        <a
                          href={issuerExplorer}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                          aria-label="View issuer on Stellar explorer"
                          title="View issuer on explorer"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No issuer recorded. Native assets do not have an issuer account.
                  </p>
                )}
              </div>
              <div className="rounded-lg border border-border/70 bg-muted/25 p-3.5">
                <p className="text-xs font-medium text-muted-foreground">Contract address</p>
                {asset.contractAddress ? (
                  <div className="mt-1.5 flex items-start justify-between gap-2">
                    <p className="font-mono text-xs break-all text-foreground">
                      {asset.contractAddress}
                    </p>
                    <div className="flex shrink-0 items-center gap-1">
                      <CopyButton value={asset.contractAddress} label="Copy contract address" />
                      {contractExplorer ? (
                        <a
                          href={contractExplorer}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                          aria-label="View contract on Stellar explorer"
                          title="View contract on explorer"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No contract address recorded for this asset.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                On-chain registry check
              </CardTitle>
              <CardDescription>
                Compares this backend record with the Soroban AssetRegistry contract on{' '}
                {STELLAR_NETWORK.label}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!CONTRACTS_CONFIGURED ? (
                <Alert variant="warning">
                  <AlertTitle>On-chain contracts are not configured</AlertTitle>
                  <AlertDescription>
                    No verified AssetRegistry deployment is configured for this network.
                  </AlertDescription>
                </Alert>
              ) : !onChainAssetAddress ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  This asset has no Stellar contract address, so it cannot be looked up in the
                  on-chain AssetRegistry. Its backend registry entry remains the source of record
                  for this page.
                </p>
              ) : onChainAssetQuery.isPending ? (
                <Spinner label="Reading on-chain AssetRegistry…" />
              ) : onChainAssetQuery.isError ? (
                <ErrorState
                  title="Could not read on-chain AssetRegistry"
                  error={onChainAssetQuery.error}
                  onRetry={() => void onChainAssetQuery.refetch()}
                  retrying={onChainAssetQuery.isFetching}
                />
              ) : onChainAssetQuery.data ? (
                <div className="space-y-3">
                  <Badge variant={onChainAssetQuery.data.enabled ? 'success' : 'warning'}>
                    {onChainAssetQuery.data.enabled
                      ? 'Registered and enabled on-chain'
                      : 'Registered but disabled on-chain'}
                  </Badge>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                      <dt className="text-muted-foreground">On-chain symbol</dt>
                      <dd className="mt-1 font-mono font-medium">
                        {onChainAssetQuery.data.symbol || '—'}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                      <dt className="text-muted-foreground">On-chain decimals</dt>
                      <dd className="mt-1 font-numeric font-medium">
                        {onChainAssetQuery.data.decimals}
                      </dd>
                    </div>
                  </dl>
                  {onChainAssetQuery.data.symbol &&
                  onChainAssetQuery.data.symbol !== asset.symbol ? (
                    <Alert variant="warning">
                      <AlertTitle>Symbol mismatch</AlertTitle>
                      <AlertDescription>
                        The backend registry lists {asset.symbol} while the on-chain AssetRegistry
                        returns {onChainAssetQuery.data.symbol}. Confirm which record is
                        authoritative before transacting.
                      </AlertDescription>
                    </Alert>
                  ) : null}
                  {onChainAssetQuery.data.decimals !== asset.decimals ? (
                    <Alert variant="warning">
                      <AlertTitle>Decimals mismatch</AlertTitle>
                      <AlertDescription>
                        Backend decimals ({asset.decimals}) differ from on-chain decimals (
                        {onChainAssetQuery.data.decimals}). Amount entry could be misinterpreted.
                      </AlertDescription>
                    </Alert>
                  ) : null}
                </div>
              ) : (
                <Alert variant="info">
                  <CircleAlert aria-hidden="true" />
                  <div className="space-y-1">
                    <AlertTitle>Not found in the on-chain AssetRegistry</AlertTitle>
                    <AlertDescription>
                      The AssetRegistry contract returned no entry for this contract address. The
                      asset may not be enabled for vault operations on-chain.
                    </AlertDescription>
                  </div>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Alert variant="info">
        <LineChart aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Market data and performance are not available</AlertTitle>
          <AlertDescription>
            RehobothWealth has no price, FX, or historical time-series integration for this
            environment. This page does not display a price, market capitalization, APY, or
            performance history for {asset.symbol}. Balance history is limited to recorded backend
            transactions shown below.
          </AlertDescription>
        </div>
      </Alert>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Recorded transactions for {asset.symbol}</CardTitle>
              <CardDescription>
                Backend transaction records whose asset symbol matches {asset.symbol}. On-chain
                Soroban vault actions are not part of this classic backend ledger.
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/transactions">
                All transactions
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {transactionsQuery.isPending && !transactionsQuery.data ? (
            <div className="py-6">
              <Spinner label="Loading recorded transactions…" />
            </div>
          ) : transactionsQuery.isError ? (
            <ErrorState
              title="Could not load transactions"
              error={transactionsQuery.error}
              onRetry={() => void transactionsQuery.refetch()}
              retrying={transactionsQuery.isFetching}
            />
          ) : relatedTransactions.length === 0 ? (
            <EmptyState
              compact
              icon={Coins}
              title={`No recorded transactions for ${asset.symbol} yet`}
              description="Transactions appear here once intents with this asset symbol are created in the backend."
            />
          ) : (
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Stellar hash</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {relatedTransactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>{transactionTypeLabel(transaction.type)}</TableCell>
                      <TableCell className="text-right font-numeric">
                        {formatAmount(transaction.amount, { maxFractionDigits: asset.decimals })}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={transaction.status} />
                      </TableCell>
                      <TableCell>
                        <span title={formatDateTime(transaction.createdAt)}>
                          {formatRelativeTime(transaction.createdAt)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {transaction.stellarTxHash ? (
                          <span className="font-mono text-xs text-muted-foreground">
                            {transaction.stellarTxHash.slice(0, 10)}…
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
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
  );
}
