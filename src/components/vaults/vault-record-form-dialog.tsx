'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Field } from '@/components/shared/field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { vaultRecordsApi } from '@/lib/api/endpoints';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage } from '@/lib/utilities/utils';
import {
  vaultRecordFormSchema,
  type VaultRecordFormOutput,
  type VaultRecordFormValues,
} from '@/lib/validation/schemas';
import type { Portfolio, Strategy, VaultRecord } from '@/types/api';

interface VaultRecordFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record?: VaultRecord | null;
  portfolios: Portfolio[];
  strategies: Strategy[];
  onSaved?: (record: VaultRecord) => void;
}

const NONE_VALUE = '__none__';

const EMPTY_VALUES: VaultRecordFormValues = {
  name: '',
  description: '',
  portfolioId: '',
  strategyId: '',
  status: 'ACTIVE',
};

export function VaultRecordFormDialog({
  open,
  onOpenChange,
  record = null,
  portfolios,
  strategies,
  onSaved,
}: VaultRecordFormDialogProps) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const isEditing = Boolean(record);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<VaultRecordFormValues, unknown, VaultRecordFormOutput>({
    resolver: zodResolver(vaultRecordFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    /* eslint-disable react-hooks/set-state-in-effect -- reset form state each time the dialog opens */
    setFormError(null);
    reset(
      record
        ? {
            name: record.name,
            description: record.description ?? '',
            portfolioId: record.portfolioId ?? '',
            strategyId: record.strategyId ?? '',
            status: record.status,
          }
        : EMPTY_VALUES,
    );
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, record, reset]);

  const mutation = useMutation({
    mutationFn: (values: VaultRecordFormOutput) => {
      const portfolioId = values.portfolioId || null;
      const strategyId = values.strategyId || null;
      if (record) {
        return vaultRecordsApi.update(record.id, {
          name: values.name,
          description: values.description,
          portfolioId,
          strategyId,
          status: values.status,
        });
      }
      return vaultRecordsApi.create({
        name: values.name,
        description: values.description,
        ...(portfolioId ? { portfolioId } : {}),
        ...(strategyId ? { strategyId } : {}),
      });
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.vaultRecords });
      void queryClient.invalidateQueries({ queryKey: queryKeys.vaultRecord(saved.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsOverview });
      if (saved.portfolioId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.analyticsPortfolio(saved.portfolioId),
        });
      }
      toast.success(isEditing ? 'Vault record updated.' : 'Vault record created.');
      onOpenChange(false);
      onSaved?.(saved);
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, 'Could not save the vault record.'));
    },
  });

  function handleOpenChange(next: boolean) {
    if (!mutation.isPending) {
      onOpenChange(next);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit vault record' : 'New backend vault record'}</DialogTitle>
          <DialogDescription>
            Backend vault records organize your off-chain bookkeeping. They are separate from the
            Soroban vaults discovered from the VaultFactory contract.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={handleSubmit((values) => {
            setFormError(null);
            mutation.mutate(values);
          })}
          noValidate
        >
          <Field id="vault-record-name" label="Name" required error={errors.name?.message}>
            <Input
              id="vault-record-name"
              placeholder="e.g. Treasury yield vault"
              maxLength={100}
              disabled={mutation.isPending}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'vault-record-name-error' : undefined}
              {...register('name')}
            />
          </Field>
          <Field
            id="vault-record-description"
            label="Description"
            optionalLabel
            error={errors.description?.message}
          >
            <Textarea
              id="vault-record-description"
              rows={3}
              maxLength={500}
              placeholder="Notes about this vault record"
              disabled={mutation.isPending}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={errors.description ? 'vault-record-description-error' : undefined}
              {...register('description')}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="vault-record-portfolio"
              label="Portfolio"
              optionalLabel
              error={errors.portfolioId?.message}
            >
              <Controller
                control={control}
                name="portfolioId"
                render={({ field }) => (
                  <Select
                    value={field.value || NONE_VALUE}
                    onValueChange={(value) => field.onChange(value === NONE_VALUE ? '' : value)}
                    disabled={mutation.isPending}
                  >
                    <SelectTrigger
                      id="vault-record-portfolio"
                      aria-invalid={errors.portfolioId ? true : undefined}
                    >
                      <SelectValue placeholder="No portfolio" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>No portfolio</SelectItem>
                      {portfolios.map((portfolio) => (
                        <SelectItem key={portfolio.id} value={portfolio.id}>
                          {portfolio.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field
              id="vault-record-strategy"
              label="Strategy"
              optionalLabel
              error={errors.strategyId?.message}
            >
              <Controller
                control={control}
                name="strategyId"
                render={({ field }) => (
                  <Select
                    value={field.value || NONE_VALUE}
                    onValueChange={(value) => field.onChange(value === NONE_VALUE ? '' : value)}
                    disabled={mutation.isPending}
                  >
                    <SelectTrigger
                      id="vault-record-strategy"
                      aria-invalid={errors.strategyId ? true : undefined}
                    >
                      <SelectValue placeholder="No strategy" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>No strategy</SelectItem>
                      {strategies.map((strategy) => (
                        <SelectItem key={strategy.id} value={strategy.id}>
                          {strategy.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>
          {isEditing ? (
            <Field id="vault-record-status" label="Status" error={errors.status?.message}>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={mutation.isPending}
                  >
                    <SelectTrigger id="vault-record-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="PAUSED">Paused</SelectItem>
                      <SelectItem value="CLOSED">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          ) : (
            <p className="text-xs text-muted-foreground">
              New vault records start with status ACTIVE. Status can be changed when editing.
            </p>
          )}
          {formError ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              {isEditing ? 'Save changes' : 'Create record'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
