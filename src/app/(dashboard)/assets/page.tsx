'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Coins, RefreshCw, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageLoading } from '@/components/shared/loading';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import {
  ALL_FILTER_VALUE,
  collectAssetNetworks,
  filterAssets,
  hasAssetFilters,
} from '@/features/assets/filters';
import { assetsApi } from '@/lib/api/endpoints';
import { ASSET_TYPE_LABELS, networkLabel } from '@/lib/formatting/labels';
import { queryKeys } from '@/lib/query/keys';
import { shortenAddress } from '@/lib/utilities/utils';
import type { AssetType } from '@/types/api';

const ASSET_TYPES: AssetType[] = [
  'NATIVE',
  'STELLAR_CREDIT',
  'FIAT_STABLECOIN',
  'TOKENIZED_RWA',
  'OTHER',
];

export default function AssetsPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>(ALL_FILTER_VALUE);
  const [activeFilter, setActiveFilter] = useState<string>(ALL_FILTER_VALUE);
  const [networkFilter, setNetworkFilter] = useState<string>(ALL_FILTER_VALUE);

  const assetsQuery = useQuery({
    queryKey: queryKeys.assets(),
    queryFn: ({ signal }) => assetsApi.list({}, signal),
  });

  const assets = useMemo(() => assetsQuery.data ?? [], [assetsQuery.data]);
  const networks = useMemo(() => collectAssetNetworks(assets), [assets]);
  const filters = useMemo(
    () => ({ search, type: typeFilter, active: activeFilter, network: networkFilter }),
    [search, typeFilter, activeFilter, networkFilter],
  );
  const filtered = useMemo(() => filterAssets(assets, filters), [assets, filters]);
  const hasFilters = hasAssetFilters(filters);

  function clearFilters() {
    setSearch('');
    setTypeFilter(ALL_FILTER_VALUE);
    setActiveFilter(ALL_FILTER_VALUE);
    setNetworkFilter(ALL_FILTER_VALUE);
  }

  if (assetsQuery.isPending && !assetsQuery.data) {
    return <PageLoading label="Loading asset registry…" />;
  }
  if (assetsQuery.isError && !assetsQuery.data) {
    return (
      <ErrorState
        title="Could not load the asset registry"
        error={assetsQuery.error}
        onRetry={() => void assetsQuery.refetch()}
        retrying={assetsQuery.isFetching}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Assets"
        title="Supported asset registry"
        description="Metadata configured in the RehobothWealth backend for assets available on the active Stellar network. Registry entries carry no price or yield data."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void assetsQuery.refetch()}
            loading={assetsQuery.isFetching && !assetsQuery.isPending}
          >
            {!(assetsQuery.isFetching && !assetsQuery.isPending) ? (
              <RefreshCw className="size-3.5" aria-hidden="true" />
            ) : null}
            Refresh
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_11rem_10rem_11rem_auto] xl:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <label htmlFor="asset-search" className="sr-only">
                Search assets
              </label>
              <Input
                id="asset-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search symbol, name, issuer, contract…"
                className="pl-9"
              />
            </div>
            <div>
              <label htmlFor="asset-type-filter" className="sr-only">
                Asset type
              </label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger id="asset-type-filter" aria-label="Filter by asset type">
                  <SelectValue placeholder="Asset type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All types</SelectItem>
                  {ASSET_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {ASSET_TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="asset-status-filter" className="sr-only">
                Registry status
              </label>
              <Select value={activeFilter} onValueChange={setActiveFilter}>
                <SelectTrigger id="asset-status-filter" aria-label="Filter by status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active only</SelectItem>
                  <SelectItem value="INACTIVE">Inactive only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="asset-network-filter" className="sr-only">
                Network
              </label>
              <Select value={networkFilter} onValueChange={setNetworkFilter}>
                <SelectTrigger id="asset-network-filter" aria-label="Filter by network">
                  <SelectValue placeholder="Network" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All networks</SelectItem>
                  {networks.map((network) => (
                    <SelectItem key={network} value={network}>
                      {networkLabel(network)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Showing {filtered.length} of {assets.length} registry asset
            {assets.length === 1 ? '' : 's'}.
          </p>
        </CardContent>
      </Card>

      {assets.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={Coins}
              title="No assets are registered"
              description="The backend asset registry returned no entries for this environment. Assets must be seeded or registered by an administrator before they can be referenced."
            />
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={Search}
              title="No assets match these filters"
              description="Adjust your search or clear the filters to see the full registry."
              action={
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <TableWrapper className="bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Network</TableHead>
                <TableHead className="text-right">Decimals</TableHead>
                <TableHead>Issuer / contract</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold">{asset.symbol}</span>
                      <span className="text-xs text-muted-foreground">{asset.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{ASSET_TYPE_LABELS[asset.assetType]}</Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">{networkLabel(asset.network)}</span>
                  </TableCell>
                  <TableCell className="text-right font-numeric">{asset.decimals}</TableCell>
                  <TableCell>
                    <span className="font-mono text-xs text-muted-foreground">
                      {asset.contractAddress
                        ? shortenAddress(asset.contractAddress, 6, 4)
                        : asset.issuer
                          ? shortenAddress(asset.issuer, 6, 4)
                          : 'Native / none'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={asset.isActive ? 'success' : 'muted'}>
                      {asset.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/assets/${asset.id}`}>
                        Details
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableWrapper>
      )}
    </div>
  );
}
