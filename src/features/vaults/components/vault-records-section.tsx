'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Database, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmActionDialog } from '@/components/shared/confirm-action-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { Spinner } from '@/components/shared/loading';
import { StatusBadge } from '@/components/shared/status-badge';
import { VaultRecordFormDialog } from '@/features/vaults/components/vault-record-form-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table';
import { portfoliosApi, strategiesApi, vaultRecordsApi } from '@/lib/api/endpoints';
import { formatDateTime } from '@/lib/formatting/date';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage } from '@/lib/utilities/utils';
import type { VaultRecord } from '@/types/api';

export function VaultRecordsSection() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VaultRecord | null>(null);
  const [deleting, setDeleting] = useState<VaultRecord | null>(null);

  const recordsQuery = useQuery({
    queryKey: queryKeys.vaultRecords,
    queryFn: ({ signal }) => vaultRecordsApi.list(signal),
  });
  const portfoliosQuery = useQuery({
    queryKey: queryKeys.portfolios,
    queryFn: ({ signal }) => portfoliosApi.list(signal),
  });
  const strategiesQuery = useQuery({
    queryKey: queryKeys.strategies(),
    queryFn: ({ signal }) => strategiesApi.list({}, signal),
  });

  const records = recordsQuery.data ?? [];
  const portfolioNames = new Map(
    (portfoliosQuery.data ?? []).map((portfolio) => [portfolio.id, portfolio.name]),
  );
  const strategyNames = new Map(
    (strategiesQuery.data ?? []).map((strategy) => [strategy.id, strategy.name]),
  );

  const deleteMutation = useMutation({
    mutationFn: (record: VaultRecord) => vaultRecordsApi.remove(record.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.vaultRecords });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsOverview });
      void queryClient.invalidateQueries({ queryKey: ['analytics', 'portfolio'] });
      setDeleting(null);
      toast.success('Vault record deleted.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Could not delete the vault record.'));
    },
  });

  function refresh() {
    void recordsQuery.refetch();
    void portfoliosQuery.refetch();
    void strategiesQuery.refetch();
  }

  return (
    <div className="space-y-4">
      <Alert variant="info">
        <Database aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>Backend vault records are bookkeeping, not on-chain vaults</AlertTitle>
          <AlertDescription>
            These records group your notes and links to portfolios or strategies. They do not
            create, pause, or control Soroban contracts. On-chain deposits and withdrawals made
            directly against a vault contract are not automatically added to the backend classic
            ledger.
          </AlertDescription>
        </div>
      </Alert>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {records.length} backend vault record{records.length === 1 ? '' : 's'}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            loading={recordsQuery.isFetching && !recordsQuery.isPending}
          >
            {!(recordsQuery.isFetching && !recordsQuery.isPending) ? (
              <RefreshCw className="size-3.5" aria-hidden="true" />
            ) : null}
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            New vault record
          </Button>
        </div>
      </div>

      {recordsQuery.isPending && !recordsQuery.data ? (
        <div className="py-10">
          <Spinner label="Loading vault records…" />
        </div>
      ) : recordsQuery.isError && !recordsQuery.data ? (
        <ErrorState
          title="Could not load vault records"
          error={recordsQuery.error}
          onRetry={() => void recordsQuery.refetch()}
          retrying={recordsQuery.isFetching}
        />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No backend vault records yet"
          description="Create a record to organize a vault strategy or portfolio link in the backend. To act on a real Soroban vault, open it from the On-chain vaults tab."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" aria-hidden="true" />
              New vault record
            </Button>
          }
        />
      ) : (
        <TableWrapper className="bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Portfolio</TableHead>
                <TableHead>Strategy</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record) => (
                <TableRow key={record.id}>
                  <TableCell>
                    <div className="flex max-w-xs flex-col">
                      <span className="font-medium">{record.name}</span>
                      {record.description ? (
                        <span className="line-clamp-2 text-xs text-muted-foreground">
                          {record.description}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={record.status} />
                  </TableCell>
                  <TableCell>
                    {record.portfolioId ? (
                      <Badge variant="outline">
                        {portfolioNames.get(record.portfolioId) ?? 'Linked portfolio'}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">Unlinked</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {record.strategyId ? (
                      <Badge variant="outline">
                        {strategyNames.get(record.strategyId) ?? 'Linked strategy'}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">Unlinked</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(record.updatedAt)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="iconSm"
                        aria-label={`Edit ${record.name}`}
                        title={`Edit ${record.name}`}
                        onClick={() => {
                          setEditing(record);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="iconSm"
                        aria-label={`Delete ${record.name}`}
                        title={`Delete ${record.name}`}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleting(record)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableWrapper>
      )}

      <VaultRecordFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        record={editing}
        portfolios={portfoliosQuery.data ?? []}
        strategies={strategiesQuery.data ?? []}
      />
      <ConfirmActionDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        title="Delete vault record?"
        description={
          deleting
            ? `"${deleting.name}" will be removed from the backend. This does not affect any Soroban vault contract.`
            : ''
        }
        confirmLabel="Delete record"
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
