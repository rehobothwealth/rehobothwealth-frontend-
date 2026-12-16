import type * as React from 'react';

export function MarketingPageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="bg-hero-glow relative overflow-hidden border-b border-border/60">
      <div
        aria-hidden="true"
        className="bg-grid-faint pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top,black_10%,transparent_70%)]"
      />
      <div className="relative mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:py-24">
        <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-primary uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-3 max-w-4xl text-3xl font-semibold tracking-[-0.035em] text-balance sm:text-4xl lg:text-[3rem] lg:leading-[1.08]">
          {title}
        </h1>
        <div className="mt-5 max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </div>
        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </section>
  );
}
