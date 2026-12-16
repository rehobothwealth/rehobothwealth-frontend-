'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/utilities/utils';

interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}

export function ErrorState({
  error,
  title = 'We could not load this data',
  onRetry,
  retrying = false,
  className,
}: ErrorStateProps) {
  const message = getErrorMessage(error, 'An unexpected error occurred. Please try again.');
  return (
    <Alert variant="destructive" className={className}>
      <CircleAlert aria-hidden="true" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </div>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry} loading={retrying}>
            {!retrying ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
            Retry
          </Button>
        ) : null}
      </div>
    </Alert>
  );
}
