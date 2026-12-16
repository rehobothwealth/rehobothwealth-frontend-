'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CircleAlert,
  Coins,
  ExternalLink,
  Gift,
  Layers,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { CopyButton } from '@/components/shared/copy-button';
import { ErrorState } from '@/components/shared/error-state';
import { LimitationsAlert } from '@/components/shared/limitations-alert';
import { PageLoading } from '@/components/shared/loading';
import { MetricCard } from '@/components/shared/metric-card';
import { PageHeader } from '@/components/shared/page-header';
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
import { useOnChainVaultDetails } from '@/lib/stellar/hooks';
import { formatBps, formatTokenUnits } from '@/lib/stellar/format';
import { formatSharePrice } from '@/lib/formatting/amount';
import { formatDate, formatDateTime } from '@/lib/formatting/date';
import { queryKeys } from '@/lib/query/keys';
import { shortenAddress } from '@/lib/utilities/utils';
import { STELLAR_CONTRACT_ID_REGEX } from '@/lib/validation/schemas';
import { useWalletConnection } from '@/features/wallet/use-wallet-connection';
import { VaultActionsPanel } from '@/features/vaults/components/vault-actions';

export default function VaultDetailPage() {
  const params = useParams<{ vaultId: string }>();
  const vaultId = typeof params.vaultId === 'string' ? params.vaultId : '';
  const isValidVaultId = STELLAR_CONTRACT_ID_REGEX.test(vaultId);
  const wallet = useWalletConnection();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const detailsQuery = useOnChainVaultDetails(isValidVaultId ? vaultId : null, wallet.readAddress);

  async function refresh() {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: queryKeys.onChain });
    } finally {
      setRefreshing(false);
    }
  }

  const backButton = (
    <Button variant="ghost" size="sm" asChild className="-ml-2">
      <Link href="/vaults">
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to vaults
      </Link>
    </Button>
  );

  if (!isValidVaultId) {
    return (
      <div className="space-y-4">
        {backButton}
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>Invalid vault contract address</AlertTitle>
            <AlertDescription>
              The vault identifier in the URL is not a valid Soroban contract address. Return to the
              vault list and open a vault from the factory registry.
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (!CONTRACTS_CONFIGURED) {
    return (
      <div className="space-y-4">
        {backButton}
        <Alert variant="warning">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>No on-chain deployment configured for {STELLAR_NETWORK.label}</AlertTitle>
            <AlertDescription>
              Vault reads and actions require configured VaultFactory and AssetRegistry contract IDs
              for this network.
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (!STELLAR_NETWORK.simulationSource) {
    return (
      <div className="space-y-4">
        {backButton}
        <Alert variant="warning">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>Read-only simulation source is not configured</AlertTitle>
            <AlertDescription>
              Set NEXT_PUBLIC_STELLAR_SIMULATION_SOURCE for {STELLAR_NETWORK.label} to enable
              Soroban vault reads.
            </AlertDescription>
          </div>
        </Alert>
      </div>
    );
  }

  if (detailsQuery.isPending && !detailsQuery.data) {
    return (
      <div className="space-y-4">
        {backButton}
        <div className="py-10">
          <PageLoading label="Reading vault state from Soroban RPC…" />
        </div>
      </div>
    );
  }

  if (detailsQuery.isError && !detailsQuery.data) {
    return (
      <div className="space-y-4">
        {backButton}
        <ErrorState
          title="Could not load this vault"
          error={detailsQuery.error}
          onRetry={() => void detailsQuery.refetch()}
          retrying={detailsQuery.isFetching}
        />
      </div>
    );
  }

  const details = detailsQuery.data;
  if (!details) {
    return null;
  }

  const { info, record } = details;
  const assetSymbol = details.rawAssetSymbol ?? 'asset';
  const shareSymbol = details.shareSymbol ?? 'shares';
  const assetDecimals = details.assetDecimals;
  const shareDecimals = details.shareDecimals;
  const sharePrice = formatSharePrice(info.sharePrice, assetDecimals, shareDecimals);
  const hasValuation = sharePrice !== null;
  const rewardSymbol = details.rewardAssetSymbol ?? 'rewards';

  const limitations = [
    'All values on this page are read directly from Soroban contract state, not from backend records.',
    'No fiat currency, USD valuation, APY, or historical performance series is computed here.',
    'Deposits, withdrawals, and reward claims made on this page are not written to the backend classic transaction ledger.',
    `${shareSymbol} shares are non-transferable; they can only be redeemed through the vault contract.`,
    ...(STELLAR_NETWORK.isTestNetwork
      ? [
          `This vault is on ${STELLAR_NETWORK.label}. Contracts on test networks hold no real-world value.`,
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      {backButton}

      <PageHeader
        eyebrow="On-chain vault"
        title={record.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">
              {record.symbol}
            </Badge>
            <Badge variant={info.active ? 'success' : 'muted'}>
              {info.active ? 'Active' : 'Inactive'}
            </Badge>
            {details.depositPaused ? <Badge variant="warning">Deposits paused</Badge> : null}
            {details.vaultPaused ? <Badge variant="warning">Vault paused</Badge> : null}
            {STELLAR_NETWORK.isTestNetwork ? <Badge variant="warning">Testnet</Badge> : null}
            <span>
              {assetSymbol} vault on {STELLAR_NETWORK.label}
            </span>
          </span>
        }
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} loading={refreshing}>
            {!refreshing ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
            Refresh
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Vault contract</span>
          <span className="truncate font-mono text-xs text-foreground">
            {shortenAddress(record.vault, 12, 10)}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <CopyButton value={record.vault} label="Copy vault contract address" />
          <Button variant="ghost" size="iconSm" asChild>
            <a
              href={explorerContractUrl(record.vault)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View vault contract on Stellar explorer"
              title="View vault contract on explorer"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>

      {details.vaultPaused ? (
        <Alert variant="warning">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>Vault is paused by the emergency manager</AlertTitle>
            <AlertDescription>
              Deposits and strategy operations may be restricted while the vault is paused.
              Withdrawals are never blocked by pauses according to the contract logic, but share
              pricing and liquidity still depend on contract state.
            </AlertDescription>
          </div>
        </Alert>
      ) : details.depositPaused ? (
        <Alert variant="warning">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>Deposits are paused</AlertTitle>
            <AlertDescription>
              The emergency manager has paused deposits into this vault. Existing shares can still
              be withdrawn.
            </AlertDescription>
          </div>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total assets"
          icon={Coins}
          value={formatTokenUnits(info.totalAssets, assetDecimals, { symbol: assetSymbol })}
          hint="Assets held by the vault, including idle and deployed capital"
        />
        <MetricCard
          label="Share price"
          icon={Layers}
          value={
            sharePrice ? (
              `${sharePrice} ${assetSymbol}`
            ) : (
              <span className="text-lg text-muted-foreground">Not established</span>
            )
          }
          hint="Contract share price per vault share (assets per share)"
        />
        <MetricCard
          label="Idle liquidity"
          icon={Coins}
          value={formatTokenUnits(info.idleAssets, assetDecimals, { symbol: assetSymbol })}
          hint="Assets held directly in the vault for withdrawals"
        />
        <MetricCard
          label="Deployed in strategies"
          icon={Layers}
          value={formatTokenUnits(info.totalDeployed, assetDecimals, { symbol: assetSymbol })}
          hint={`${info.strategyCount} strateg${info.strategyCount === 1 ? 'y' : 'ies'} registered`}
        />
        <MetricCard
          label="Total shares"
          icon={Layers}
          value={formatTokenUnits(info.totalShares, shareDecimals, { symbol: shareSymbol })}
          hint="Outstanding non-transferable vault shares"
        />
        <MetricCard
          label="Your shares"
          icon={Wallet}
          value={
            details.userShares === null ? (
              <span className="text-lg text-muted-foreground">Unavailable</span>
            ) : (
              formatTokenUnits(details.userShares, shareDecimals, { symbol: shareSymbol })
            )
          }
          hint={
            wallet.readAddress
              ? `Read for ${shortenAddress(wallet.readAddress, 6, 4)}`
              : 'Connect Freighter to view your position'
          }
        />
        <MetricCard
          label="Your position (estimated)"
          icon={Wallet}
          value={
            details.userPosition === null ? (
              <span className="text-lg text-muted-foreground">Unavailable</span>
            ) : (
              formatTokenUnits(details.userPosition, assetDecimals, { symbol: assetSymbol })
            )
          }
          hint="Pro-rata asset value reported by the vault contract"
        />
        <MetricCard
          label="Claimable rewards"
          icon={Gift}
          value={formatTokenUnits(details.claimable, details.rewardAssetDecimals, {
            symbol: rewardSymbol,
          })}
          hint={
            details.rewardPool
              ? 'Accrued in the YieldDistributor pool'
              : 'No reward pool configured'
          }
        />
      </div>

      {!hasValuation ? (
        <Alert variant="warning">
          <CircleAlert aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>Share price is not established</AlertTitle>
            <AlertDescription>
              The vault contract reports a zero share price. Deposits are valued 1:1 until shares
              exist; position valuations shown as zero are not losses.
            </AlertDescription>
          </div>
        </Alert>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Deposit, withdraw, and claim rewards</CardTitle>
            <CardDescription>
              Every action is simulated on Soroban RPC first, then signed by your Freighter wallet
              and tracked until the network confirms it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <VaultActionsPanel details={details} vaultId={vaultId} />
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Contract facts</CardTitle>
              <CardDescription>
                Identifiers and configuration read from the contracts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border/60 text-sm">
                <div className="flex items-start justify-between gap-4 py-2.5 first:pt-0">
                  <dt className="text-muted-foreground">Vault</dt>
                  <dd className="font-mono text-xs break-all">{record.vault}</dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Underlying asset</dt>
                  <dd className="text-right">
                    <span className="font-mono text-xs break-all">{info.asset}</span>
                    {details.assetInfo ? (
                      <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">
                        Symbol {details.assetInfo.symbol || '—'} · decimals{' '}
                        {details.assetInfo.decimals} ·{' '}
                        {details.assetInfo.enabled
                          ? 'enabled in AssetRegistry'
                          : 'disabled in AssetRegistry'}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">
                        Not found in the on-chain AssetRegistry
                      </p>
                    )}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Share token</dt>
                  <dd className="font-mono text-xs break-all">{info.shareToken}</dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Factory</dt>
                  <dd className="font-mono text-xs break-all">{info.factory}</dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="text-right text-xs">{formatDateTime(record.createdAt * 1000)}</dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5 last:pb-0">
                  <dt className="text-muted-foreground">Last fee accrual</dt>
                  <dd className="text-right text-xs">
                    {info.lastFeeAccrual > 0
                      ? formatDateTime(info.lastFeeAccrual * 1000)
                      : 'No fee accrual recorded'}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                Fees and risk limits
              </CardTitle>
              <CardDescription>
                Read from FeeManager and RiskManager contracts. A zero limit amount means the
                contract does not cap that value.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {details.feeConfig ? (
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                    <dt className="text-muted-foreground">Management fee</dt>
                    <dd className="mt-1 font-numeric font-medium">
                      {formatBps(details.feeConfig.managementFeeBps)}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-border/70 bg-muted/25 p-3">
                    <dt className="text-muted-foreground">Performance fee</dt>
                    <dd className="mt-1 font-numeric font-medium">
                      {formatBps(details.feeConfig.performanceFeeBps)}
                    </dd>
                  </div>
                  <div className="col-span-2 rounded-lg border border-border/70 bg-muted/25 p-3">
                    <dt className="text-muted-foreground">Fee recipient</dt>
                    <dd className="mt-1 font-mono text-[0.6875rem] break-all">
                      {details.feeConfig.feeRecipient || 'Not set'}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Fee configuration could not be read from the FeeManager contract.
                </p>
              )}

              {details.riskLimits ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Effective risk limits</p>
                  <dl className="grid grid-cols-2 gap-2 text-[0.6875rem]">
                    <div className="rounded-md border border-border/60 p-2.5">
                      <dt className="text-muted-foreground">Max single deposit</dt>
                      <dd className="mt-0.5 font-numeric font-medium">
                        {details.riskLimits.maxSingleDeposit > 0n
                          ? formatTokenUnits(details.riskLimits.maxSingleDeposit, assetDecimals, {
                              symbol: assetSymbol,
                            })
                          : 'Not limited'}
                      </dd>
                    </div>
                    <div className="rounded-md border border-border/60 p-2.5">
                      <dt className="text-muted-foreground">Max user deposit</dt>
                      <dd className="mt-0.5 font-numeric font-medium">
                        {details.riskLimits.maxUserDeposit > 0n
                          ? formatTokenUnits(details.riskLimits.maxUserDeposit, assetDecimals, {
                              symbol: assetSymbol,
                            })
                          : 'Not limited'}
                      </dd>
                    </div>
                    <div className="rounded-md border border-border/60 p-2.5">
                      <dt className="text-muted-foreground">Max vault total assets</dt>
                      <dd className="mt-0.5 font-numeric font-medium">
                        {details.riskLimits.maxVaultTotalAssets > 0n
                          ? formatTokenUnits(
                              details.riskLimits.maxVaultTotalAssets,
                              assetDecimals,
                              {
                                symbol: assetSymbol,
                              },
                            )
                          : 'Not limited'}
                      </dd>
                    </div>
                    <div className="rounded-md border border-border/60 p-2.5">
                      <dt className="text-muted-foreground">Max single withdrawal</dt>
                      <dd className="mt-0.5 font-numeric font-medium">
                        {details.riskLimits.maxSingleWithdrawal > 0n
                          ? formatTokenUnits(
                              details.riskLimits.maxSingleWithdrawal,
                              assetDecimals,
                              {
                                symbol: assetSymbol,
                              },
                            )
                          : 'Not limited'}
                      </dd>
                    </div>
                    <div className="rounded-md border border-border/60 p-2.5">
                      <dt className="text-muted-foreground">Max strategy exposure</dt>
                      <dd className="mt-0.5 font-numeric font-medium">
                        {formatBps(details.riskLimits.maxStrategyExposureBps)}
                      </dd>
                    </div>
                    <div className="rounded-md border border-border/60 p-2.5">
                      <dt className="text-muted-foreground">Max total exposure</dt>
                      <dd className="mt-0.5 font-numeric font-medium">
                        {formatBps(details.riskLimits.maxTotalExposureBps)}
                      </dd>
                    </div>
                    <div className="col-span-2 rounded-md border border-border/60 p-2.5">
                      <dt className="text-muted-foreground">Max slippage</dt>
                      <dd className="mt-0.5 font-numeric font-medium">
                        {formatBps(details.riskLimits.maxSlippageBps)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Risk limits could not be read from the RiskManager contract.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Strategy positions</CardTitle>
          <CardDescription>
            Per-strategy asset balances reported by the vault contract and metadata from
            StrategyRegistry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {details.strategies.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              This vault has no strategies registered. All assets remain idle in the vault.
            </p>
          ) : (
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Strategy</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Max allocation</TableHead>
                    <TableHead className="text-right">Position</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {details.strategies.map((strategy) => (
                    <TableRow key={strategy.strategyId}>
                      <TableCell>
                        {strategy.info ? (
                          <div className="flex flex-col">
                            <span className="font-medium">
                              #{strategy.strategyId} · {strategy.info.name}
                            </span>
                            <span className="font-mono text-[0.6875rem] text-muted-foreground">
                              {shortenAddress(strategy.info.adapter, 8, 6)}
                            </span>
                          </div>
                        ) : (
                          <span>Strategy #{strategy.strategyId}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {strategy.info ? (
                          <Badge variant={strategy.info.active ? 'success' : 'muted'}>
                            {strategy.info.active ? 'Active' : 'Inactive'}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">Not registered</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-numeric">
                        {strategy.info ? formatBps(strategy.info.maxAllocationBps) : '—'}
                      </TableCell>
                      <TableCell className="text-right font-numeric">
                        {formatTokenUnits(strategy.position, assetDecimals, {
                          symbol: assetSymbol,
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>
          )}
        </CardContent>
      </Card>

      <LimitationsAlert limitations={limitations} />

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-3.5" aria-hidden="true" />
        <span>
          Deployment record: {STELLAR_NETWORK.deploymentSource ?? 'environment configuration'}
          {STELLAR_NETWORK.deployedAt
            ? ` · deployed ${formatDate(STELLAR_NETWORK.deployedAt)}`
            : ''}
          . No independent audit is claimed.
        </span>
      </div>
    </div>
  );
}
