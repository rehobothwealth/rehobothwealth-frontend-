import * as React from 'react';
import { cn } from '@/lib/utilities/utils';

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-[inset_0_1px_1px_0_rgb(0_0_0/0.03)] transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground/75 focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive/70 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/15',
        className,
      )}
      {...props}
    />
  );
}
