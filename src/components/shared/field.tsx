import type * as React from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utilities/utils';

interface FieldProps {
  id: string;
  label: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
  optionalLabel?: boolean;
}

export function Field({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className,
  optionalLabel = false,
}: FieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>
          {label}
          {required ? (
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          ) : null}
        </Label>
        {optionalLabel && !required ? (
          <span className="text-xs text-muted-foreground">Optional</span>
        ) : null}
      </div>
      <div data-describedby={describedBy || undefined}>{children}</div>
      {hint ? (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
