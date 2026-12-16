import type { LucideIcon } from 'lucide-react';
import type * as React from 'react';
import { cn } from '@/lib/utilities/utils';

interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  badge?: React.ReactNode;
  className?: string;
}

export function MetricCard({ label, value, hint, icon: Icon, badge, className }: MetricCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] sm:p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground">{label}</p>
        {Icon ? (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/35 text-muted-foreground">
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-2">
        <p className="font-numeric text-2xl font-semibold tracking-[-0.02em] text-foreground">
          {value}
        </p>
        {badge}
      </div>
      {hint ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
