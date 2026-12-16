import Link from 'next/link';
import { Compass } from 'lucide-react';
import { BrandLogo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="bg-hero-glow flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-16 text-center"
    >
      <BrandLogo />
      <div className="mt-10 flex size-12 items-center justify-center rounded-2xl border border-border bg-card text-primary shadow-sm">
        <Compass className="size-6" aria-hidden="true" />
      </div>
      <p className="mt-6 font-mono text-xs tracking-[0.2em] text-primary uppercase">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
        This page could not be found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        The page may have moved, or the link may be incorrect. Head back to the home page or open
        your dashboard.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard">Open dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
