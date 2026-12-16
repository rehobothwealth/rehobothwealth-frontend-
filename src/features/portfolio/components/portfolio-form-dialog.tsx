'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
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
import { Textarea } from '@/components/ui/textarea';
import { portfoliosApi } from '@/lib/api/endpoints';
import { queryKeys } from '@/lib/query/keys';
import { getErrorMessage } from '@/lib/utilities/utils';
import {
  portfolioFormSchema,
  type PortfolioFormOutput,
  type PortfolioFormValues,
} from '@/lib/validation/schemas';
import type { Portfolio } from '@/types/api';

interface PortfolioFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  portfolio?: Portfolio | null;
  onSaved?: (portfolio: Portfolio) => void;
}

const EMPTY_VALUES: PortfolioFormValues = {
  name: '',
  description: '',
  baseCurrency: 'USD',
};

export function PortfolioFormDialog({
  open,
  onOpenChange,
  portfolio = null,
  onSaved,
}: PortfolioFormDialogProps) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const isEditing = Boolean(portfolio);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PortfolioFormValues, unknown, PortfolioFormOutput>({
    resolver: zodResolver(portfolioFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    /* eslint-disable react-hooks/set-state-in-effect -- reset form state each time the dialog opens */
    setFormError(null);
    reset(
      portfolio
        ? {
            name: portfolio.name,
            description: portfolio.description ?? '',
            baseCurrency: portfolio.baseCurrency,
          }
        : EMPTY_VALUES,
    );
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, portfolio, reset]);

  const mutation = useMutation({
    mutationFn: (values: PortfolioFormOutput) => {
      const payload = {
        name: values.name,
        description: values.description || undefined,
        baseCurrency: values.baseCurrency,
      };
      return portfolio
        ? portfoliosApi.update(portfolio.id, payload)
        : portfoliosApi.create(payload);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.portfolios });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsOverview });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analyticsPortfolio(saved.id) });
      toast.success(isEditing ? 'Portfolio updated.' : 'Portfolio created.');
      onOpenChange(false);
      onSaved?.(saved);
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, 'Could not save the portfolio.'));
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
          <DialogTitle>{isEditing ? 'Edit portfolio' : 'New portfolio'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the portfolio name, description, or preferred base currency label.'
              : 'Create a portfolio record to group backend vault records and view per-portfolio analytics.'}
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
          <Field id="portfolio-name" label="Name" required error={errors.name?.message}>
            <Input
              id="portfolio-name"
              placeholder="e.g. Core income portfolio"
              maxLength={100}
              disabled={mutation.isPending}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'portfolio-name-error' : undefined}
              {...register('name')}
            />
          </Field>
          <Field
            id="portfolio-description"
            label="Description"
            optionalLabel
            error={errors.description?.message}
            hint="Optional context about the purpose of this portfolio."
          >
            <Textarea
              id="portfolio-description"
              rows={3}
              placeholder="What is this portfolio for?"
              maxLength={500}
              disabled={mutation.isPending}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={errors.description ? 'portfolio-description-error' : undefined}
              {...register('description')}
            />
          </Field>
          <Field
            id="portfolio-base-currency"
            label="Base currency label"
            required
            error={errors.baseCurrency?.message}
            hint="A three-letter code such as USD. This is a label preference only — the application does not perform currency conversion or fiat valuation."
          >
            <Input
              id="portfolio-base-currency"
              placeholder="USD"
              maxLength={3}
              autoComplete="off"
              disabled={mutation.isPending}
              aria-invalid={errors.baseCurrency ? true : undefined}
              aria-describedby={
                errors.baseCurrency
                  ? 'portfolio-base-currency-error portfolio-base-currency-hint'
                  : 'portfolio-base-currency-hint'
              }
              {...register('baseCurrency')}
            />
          </Field>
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
              {isEditing ? 'Save changes' : 'Create portfolio'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
