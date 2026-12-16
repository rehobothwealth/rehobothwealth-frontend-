'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  CircleAlert,
  Coins,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Vault as VaultIcon,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmedNetUnitsTable } from '@/features/analytics/components/confirmed-net-units-table';
import { PortfolioFormDialog } from '@/features/portfolio/components/portfolio-form-dialog';
import { ConfirmActionDialog } from '@/components/shared/confirm-action-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LimitationsAlert } from '@/components/shared/limitations-alert';
import { Spinner } from '@/components/shared/loading';
import { MetricCard } from '@/components/shared/metric-card';
import { PageHeader } from '@/components/shared/page-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { analyticsApi, portfoliosApi } from '@/lib/api/endpoints';
import { formatDateTime } from '@/lib/formatting/date';
import { queryKeys } from '@/lib/query/keys';
import { cn, getErrorMessage } from '@/lib/utilities/utils';
import type { Portfolio } from '@/types/api';

export default function PortfolioPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Portfolio | null>(null);
  const [deleting, setDeleting] = useState<Portfolio | null>(null);

  const portfoliosQuery = useQuery({
    queryKey: queryKeys.portfolios,
    queryFn: ({ signal }) => portfoliosApi.list(signal),
  });

  const portfolios = portfoliosQuery.data ?? [];
  const activePortfolio =
    portfolios.find((portfolio) => portfolio.id === selectedId) ?? portfolios[0] ?? null;

  const analyticsQuery = useQuery({
    queryKey: queryKeys.analyticsPortfolio(activePortfolio?.id ?? ''),
    queryFn: ({ signal }) => analyticsApi.portfolio(activePortfolio?.id ?? '', signal),
    enabled: Boolean(activePortfolio?.id),
  });

  const deleteMutation = useMutation({
    mutationFn: (portfolio: Portfolio) => portfoliosApi.remove(portfolio.id),
    onSuccess: (_result, portfolio) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.portfolios });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsOverview });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsPortfolio(portfolio.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.vaultRecords });
      if (selectedId === portfolio.id) {
        setSelectedId(null);
      }
      setDeleting(null);
      toast.success('Portfolio deleted.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not delete the portfolio.'));
    },
  });

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(portfolio: Portfolio) {
    setEditing(portfolio);
    setFormOpen(true);
  }

  const analytics = analyticsQuery.data ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Portfolio"
        title="Portfolio groups"
        description="Organize backend vault records into portfolios and review confirmed, per-portfolio activity. Analytics count reconciled backend records only — on-chain vault positions are read separately on the Vaults page."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void portfoliosQuery.refetch()}
              loading={portfoliosQuery.isFetching && !portfoliosQuery.isPending}
            >
              {!(portfoliosQuery.isFetching && !portfoliosQuery.isPending) ? (
                <RefreshCw className="size-3.5" aria-hidden="true" />
              ) : null}
              Refresh
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" aria-hidden="true" />
              New portfolio
            </Button>
          </div>
        }
      />

      {portfoliosQuery.isPending && !portfoliosQuery.data ? (
        <div className="py-10">
          <Spinner label="Loading portfolios…" />
        </div>
      ) : portfoliosQuery.isError && !portfoliosQuery.data ? (
        <ErrorState
          title="Could not load portfolios"
          error={portfoliosQuery.error}
          onRetry={() => void portfoliosQuery.refetch()}
          retrying={portfoliosQuery.isFetching}
        />
      ) : portfolios.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={Briefcase}
              title="No portfolios yet"
              description="Create a portfolio to group backend vault records, then attach vault records from the Vaults page."
              action={
                <Button onClick={openCreate}>
                  <Plus className="size-4" aria-hidden="true" />
                  Create portfolio
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
          <Card className="lg:sticky lg:top-20">
            <CardHeader>
              <CardTitle className="text-base">Your portfolios</CardTitle>
              <CardDescription>
                {portfolios.length} portfolio{portfolios.length === 1 ? '' : 's'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {portfolios.map((portfolio) => {
                const selected = activePortfolio?.id === portfolio.id;
                return (
                  <div
                    key={portfolio.id}
                    className={cn(
                      'rounded-lg border p-3 transition-colors',
                      selected
                        ? 'border-primary/40 bg-primary/6'
                        : 'border-border/70 bg-background hover:border-primary/25',
                    )}
                  >
                    <button
                      type="button"
                      className="w-full space-y-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                      onClick={() => setSelectedId(portfolio.id)}
                      aria-pressed={selected}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold">{portfolio.name}</span>
                        <Badge variant="outline" className="font-mono text-[0.625rem]">
                          {portfolio.baseCurrency}
                        </Badge>
                      </div>
                      {portfolio.description ? (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {portfolio.description}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground italic">No description</p>
                      )}
                    </button>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[0.625rem] text-muted-foreground">
                        Updated {formatDateTime(portfolio.updatedAt)}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="iconSm"
                          aria-label={`Edit ${portfolio.name}`}
                          title={`Edit ${portfolio.name}`}
                          onClick={() => openEdit(portfolio)}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="iconSm"
                          aria-label={`Delete ${portfolio.name}`}
                          title={`Delete ${portfolio.name}`}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setDeleting(portfolio)}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <div className="min-w-0 space-y-5">
            {!activePortfolio ? null : analyticsQuery.isPending && !analyticsQuery.data ? (
              <Card>
                <CardContent className="py-10">
                  <Spinner label={`Loading analytics for ${activePortfolio.name}…`} />
                </CardContent>
              </Card>
            ) : analyticsQuery.isError && !analyticsQuery.data ? (
              <ErrorState
                title="Could not load portfolio analytics"
                error={analyticsQuery.error}
                onRetry={() => void analyticsQuery.refetch()}
                retrying={analyticsQuery.isFetching}
              />
            ) : analytics ? (
              <>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold tracking-[-0.02em]">
                      {analytics.portfolio.name}
                    </h2>
                    <Badge variant="outline" className="font-mono">
                      {analytics.portfolio.baseCurrency}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {analytics.portfolio.description || 'No description for this portfolio.'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Analytics generated {formatDateTime(analytics.generatedAt)}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <MetricCard
                    label="Vault records"
                    value={analytics.vaults.total}
                    hint="Backend vault records attached to this portfolio."
                    icon={VaultIcon}
                  />
                  <MetricCard
                    label="Linked strategies"
                    value={analytics.vaults.linkedStrategyCount}
                    hint="Distinct backend strategy records linked through vault records."
                    icon={Coins}
                  />
                  <MetricCard
                    label="Deposit records"
                    value={analytics.lifecycle.deposits.total}
                    hint={`${analytics.lifecycle.deposits.byStatus.CONFIRMED ?? 0} confirmed`}
                    icon={Briefcase}
                  />
                  <MetricCard
                    label="Withdrawal records"
                    value={analytics.lifecycle.withdrawals.total}
                    hint={`${analytics.lifecycle.withdrawals.byStatus.CONFIRMED ?? 0} confirmed`}
                    icon={Briefcase}
                  />
                </div>

                <LimitationsAlert limitations={analytics.limitations} />

                <Card>
                  <CardHeader>
                    <CardTitle>Confirmed balances by asset</CardTitle>
                    <CardDescription>
                      Within this portfolio&apos;s linked vault records, confirmed deposits minus
                      confirmed withdrawals in native token units.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ConfirmedNetUnitsTable
                      rows={analytics.confirmedNetUnits}
                      emptyTitle="No confirmed balances in this portfolio"
                      emptyDescription="Once deposits and withdrawals linked to this portfolio are confirmed on-chain and reconciled by the backend, their net units appear here."
                    />
                  </CardContent>
                </Card>

                <Alert variant="info">
                  <CircleAlert aria-hidden="true" />
                  <div className="space-y-1">
                    <AlertTitle>Base currency is a display label</AlertTitle>
                    <AlertDescription>
                      {analytics.portfolio.baseCurrency} is stored as a preference on the portfolio
                      record. No FX conversion, market pricing, or fiat total is calculated by the
                      backend or this interface.
                    </AlertDescription>
                  </div>
                </Alert>
              </>
            ) : null}
          </div>
        </div>
      )}

      <PortfolioFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        portfolio={editing}
        onSaved={(saved) => setSelectedId(saved.id)}
      />
      <ConfirmActionDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        title="Delete portfolio?"
        description={
          deleting
            ? `"${deleting.name}" will be removed. Vault records linked to this portfolio must be reassigned first if the backend rejects the deletion.`
            : ''
        }
        confirmLabel="Delete portfolio"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) {
            deleteMutation.mutate(deleting);
          }
        }}
      />
    </div>
  );
}
