import type * as React from 'react';
import { cn } from '@/lib/utilities/utils';

export function MarketingSection({
  id,
  className,
  containerClassName,
  children,
}: {
  id?: string;
  className?: string;
  containerClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn('relative py-16 sm:py-20 lg:py-24', className)}>
      <div className={cn('mx-auto w-full max-w-7xl px-5 sm:px-8', containerClassName)}>
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow ? (
        <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-primary uppercase">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-3xl lg:text-[2.1rem] lg:leading-[1.15]">
        {title}
      </h2>
      {description ? (
        <div className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
          {description}
        </div>
      ) : null}
    </div>
  );
}

export function IconTile({
  icon: Icon,
  className,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/15 bg-primary/8 text-primary',
        className,
      )}
    >
      <Icon className="size-[1.15rem]" aria-hidden="true" />
    </div>
  );
}
