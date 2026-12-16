'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CircleAlert,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Vault as VaultIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { CopyButton } from '@/components/shared/copy-button';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/shared/page-header';
import { PageLoading } from '@/components/shared/loading';
import { VaultRecordsSection } from '@/features/vaults/components/vault-records-section';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CONTRACTS_CONFIGURED, STELLAR_NETWORK, explorerContractUrl } from '@/config/stellar';
import { useOnChainVaults } from '@/lib/stellar/hooks';
import { formatTokenUnits } from '@/lib/stellar/format';
import { formatSharePrice } from '@/lib/formatting/amount';
import { formatDate } from '@/lib/formatting/date';
import { shortenAddress } from '@/lib/utilities/utils';

function OnChainVaultsSection() {
  const queryClient = useQueryClient();
  const vaultsQuery = useOnChainVaults();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ['stellar', 'onchain'] });
    } finally {
      setRefreshing(false);
    }
  }

  if (!CONTRACTS_CONFIGURED) {
    return (
      <Alert variant="warning">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>No on-chain deployment configured for {STELLAR_NETWORK.label}</AlertTitle>
          <AlertDescription>
            The VaultFactory and AssetRegistry contract IDs are not configured for this environment.
            On-chain vault discovery and actions are unavailable until a deployment record is
            supplied.
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  if (!STELLAR_NETWORK.simulationSource) {
    return (
      <Alert variant="warning">
        <CircleAlert aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Read-only simulation source is not configured</AlertTitle>
          <AlertDescription>
            Reading Soroban contract state requires a funded simulation source account. Set
            NEXT_PUBLIC_STELLAR_SIMULATION_SOURCE for this network to enable vault reads.
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            Discovered from the VaultFactory contract
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Read directly from Soroban on {STELLAR_NETWORK.label}
            {STELLAR_NETWORK.deployedAt
              ? ` · deployed ${formatDate(STELLAR_NETWORK.deployedAt)}`
              : ''}
            {STELLAR_NETWORK.deploymentSource ? ` · ${STELLAR_NETWORK.deploymentSource}` : ''}.
            Values are contract state, not backend records.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refresh()} loading={refreshing}>
          {!refreshing ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
          Refresh
        </Button>
      </div>

      {vaultsQuery.isPending && !vaultsQuery.data ? (
        <div className="py-10">
          <PageLoading label="Reading vaults from Soroban RPC…" />
        </div>
      ) : vaultsQuery.isError && !vaultsQuery.data ? (
        <ErrorState
          title="Could not load on-chain vaults"
          error={vaultsQuery.error}
          onRetry={() => void vaultsQuery.refetch()}
          retrying={vaultsQuery.isFetching}
        />
      ) : (vaultsQuery.data ?? []).length === 0 ? (
        <EmptyState
          icon={VaultIcon}
          title="No vaults registered in the VaultFactory"
          description="The factory contract returned zero vaults for this deployment. No on-chain deposit or withdrawal is available yet."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {(vaultsQuery.data ?? []).map(
            ({ record, info, assetInfo, depositPaused, vaultPaused, infoError }) => {
              const assetDecimals = assetInfo?.decimals ?? 7;
              const shareDecimals = assetDecimals;
              const assetSymbol = assetInfo?.symbol ?? 'units';
              const sharePrice = info
                ? formatSharePrice(info.sharePrice, assetDecimals, shareDecimals)
                : null;
              const isActive = info?.active ?? record.active;
              return (
                <Card key={record.vault} className="flex flex-col">
                  <CardHeader className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{record.name}</CardTitle>
                        <CardDescription className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline" className="font-mono text-[0.625rem]">
                            {record.symbol}
                          </Badge>
                          <span className="text-xs">{assetSymbol} vault</span>
                        </CardDescription>
                      </div>
                      <Badge variant={isActive ? 'success' : 'muted'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {depositPaused === true ? (
                        <Badge variant="warning">Deposits paused</Badge>
                      ) : depositPaused === false ? (
                        <Badge variant="success">Deposits open</Badge>
                      ) : null}
                      {vaultPaused === true ? <Badge variant="warning">Vault paused</Badge> : null}
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-4">
                    {info ? (
                      <dl className="grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                          <dt className="text-muted-foreground">Total assets</dt>
                          <dd className="mt-1 font-numeric text-sm font-semibold">
                            {formatTokenUnits(info.totalAssets, assetDecimals, {
                              symbol: assetSymbol,
                            })}
                          </dd>
                        </div>
                        <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                          <dt className="text-muted-foreground">Share price</dt>
                          <dd className="mt-1 font-numeric text-sm font-semibold">
                            {sharePrice ? `${sharePrice} ${assetSymbol}/share` : 'Not established'}
                          </dd>
                        </div>
                        <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                          <dt className="text-muted-foreground">Idle liquidity</dt>
                          <dd className="mt-1 font-numeric text-sm font-semibold">
                            {formatTokenUnits(info.idleAssets, assetDecimals, {
                              symbol: assetSymbol,
                            })}
                          </dd>
                        </div>
                        <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                          <dt className="text-muted-foreground">Strategies</dt>
                          <dd className="mt-1 font-numeric text-sm font-semibold">
                            {info.strategyCount}
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <Alert variant="warning">
                        <AlertTitle>Vault state unavailable</AlertTitle>
                        <AlertDescription>
                          {infoError ?? 'The vault state could not be read from the RPC endpoint.'}
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
                        <span className="font-medium">Vault contract</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-background px-2.5 py-1.5">
                        <span className="truncate font-mono text-[0.6875rem] text-muted-foreground">
                          {shortenAddress(record.vault, 10, 8)}
                        </span>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <CopyButton value={record.vault} label="Copy vault contract address" />
                          <a
                            href={explorerContractUrl(record.vault)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                            aria-label={`View ${record.name} contract on Stellar explorer`}
                          >
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="mt-auto">
                      <Button asChild className="w-full">
                        <Link href={`/vaults/${record.vault}`}>
                          Open vault
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            },
          )}
        </div>
      )}
    </div>
  );
}

export default function VaultsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Vaults"
        title="Vault discovery and on-chain actions"
        description="Discover InvestmentVault contracts registered in the VaultFactory and manage off-chain vault records separately. Deposits and withdrawals are signed by your wallet and simulated before submission."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/security">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Security model
            </Link>
          </Button>
        }
      />

      <Alert variant="info">
        <VaultIcon aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Two kinds of vault data</AlertTitle>
          <AlertDescription>
            <span className="font-medium text-foreground">On-chain vaults</span> are Soroban
            contracts with real token balances, share prices, pause flags, and strategy positions.
            <span className="font-medium text-foreground"> Backend vault records</span> are
            user-owned database records for grouping and notes. Actions on an on-chain vault require
            Freighter and are not written to the backend classic transaction list.
          </AlertDescription>
        </div>
      </Alert>

      <Tabs defaultValue="onchain">
        <TabsList>
          <TabsTrigger value="onchain">On-chain vaults</TabsTrigger>
          <TabsTrigger value="records">Backend vault records</TabsTrigger>
        </TabsList>
        <TabsContent value="onchain">
          <OnChainVaultsSection />
        </TabsContent>
        <TabsContent value="records">
          <VaultRecordsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
